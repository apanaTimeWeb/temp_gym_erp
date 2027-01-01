// RESPONSIBILITY: Orchestrates idempotent feature-flag create, update, toggle, and soft-delete inside UnitOfWork (Rules 8A.1, 75, 103).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> ReadRepo/WriteRepo -> ApiSuccess.

import { HttpStatus, Injectable } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import { SUPERADMIN_FEATURES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-constants/superadmin-features-management.constants';
import {
  deriveFeatureFlagKey,
  isPgUniqueViolation,
  normalizeTenantIds,
  resolveFlagDisplayName,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-domain/superadmin-features-management.domain';
import {
  SuperadminFeatureDuplicateKeyException,
  SuperadminFeatureInvalidPayloadException,
  SuperadminFeatureInvalidTenantsException,
  SuperadminFeatureNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-exceptions/superadmin-features-management.exceptions';
import { SuperadminFeaturesManagementMapper } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-mappers/superadmin-features-management.mapper';
import { SuperadminFeaturesManagementReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/superadmin-features-management-read.repository';
import { SuperadminFeaturesManagementWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-repositories/superadmin-features-management-write.repository';

import type { SuperadminFeatureFlagCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-dto/superadmin-features-management-create.dto';
import type { SuperadminFeatureFlagUpdateDto } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-dto/superadmin-features-management-update.dto';
import type {
  FeatureFlagWire,
  IdempotentFeaturesCommandResult,
} from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-types/superadmin-features-management.types';
import type { EntityManager } from 'typeorm';

/** Command orchestrator protecting all 4 feature-flag mutations with durable PG idempotency and outbox writes. */
@Injectable()
export class SuperadminFeaturesManagementOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly readRepo: SuperadminFeaturesManagementReadRepository,
    private readonly writeRepo: SuperadminFeaturesManagementWriteRepository,
  ) {}

  private async assertActiveTenants(manager: EntityManager, ids: readonly string[]): Promise<void> {
    if (ids.length === 0) return;
    const found = await this.readRepo.findActiveTenantIds(ids, manager);
    if (found.length !== ids.length) {
      throw new SuperadminFeatureInvalidTenantsException(ids.length - found.length);
    }
  }

  private ok<T>(
    message: string,
    data: T,
    requestId: string,
    statusCode = HttpStatus.OK,
  ): Omit<IdempotentFeaturesCommandResult<T>, 'replayed'> {
    return { statusCode, body: { success: true as const, message, data, requestId } };
  }

  /** Creates a global feature flag with optional canary gym overrides (race-safe 23505 -> 409). */
  async createFlag(
    dto: SuperadminFeatureFlagCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentFeaturesCommandResult<FeatureFlagWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const cleanName = sanitizePlainText(dto.name);
    const cleanDesc = dto.description !== undefined ? sanitizePlainText(dto.description) : '';
    const flagKey = deriveFeatureFlagKey(dto.flagKey ?? cleanName);
    const tenantIds = normalizeTenantIds(dto.enabledTenantIds);
    const isGlobalEnabled = Boolean(dto.isGlobalEnabled);
    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/features/flags',
        idempotencyKey,
        payload: {
          flagKey,
          name: cleanName,
          description: cleanDesc,
          isGlobalEnabled,
          enabledTenantIds: tenantIds,
        },
      },
      async () => {
        if (await this.readRepo.existsGlobalFlagKey(flagKey)) {
          throw new SuperadminFeatureDuplicateKeyException(flagKey);
        }
        try {
          const created = await this.unitOfWork.execute(dataSource, async (session) => {
            await this.assertActiveTenants(session.manager, tenantIds);
            const flagId = await this.writeRepo.createGlobalFlag(session.manager, {
              flagKey,
              name: cleanName,
              description: cleanDesc.length > 0 ? cleanDesc : null,
              isEnabled: isGlobalEnabled,
            });
            await this.writeRepo.syncTenantOverrides(session.manager, flagKey, tenantIds);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: SUPERADMIN_FEATURES_EVENTS.FLAG_CREATED,
              flagId,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              payload: { flagId, flagKey, isGlobalEnabled, canaryCount: tenantIds.length },
            });
            const row = await this.readRepo.findGlobalFlagById(flagId, session.manager);
            if (!row) throw new SuperadminFeatureNotFoundException(flagId);
            return row;
          });
          return this.ok(
            'Feature flag created successfully.',
            SuperadminFeaturesManagementMapper.toFlagWire(created),
            requestId,
            HttpStatus.CREATED,
          );
        } catch (err) {
          if (isPgUniqueViolation(err)) throw new SuperadminFeatureDuplicateKeyException(flagKey);
          throw err;
        }
      },
    );
  }

  /** Updates flag metadata, global switch, and/or canary gym overrides atomically under FOR UPDATE. */
  async updateFlag(
    flagId: string,
    dto: SuperadminFeatureFlagUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentFeaturesCommandResult<FeatureFlagWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const tenantIds =
      dto.enabledTenantIds !== undefined ? normalizeTenantIds(dto.enabledTenantIds) : undefined;
    const hasUpdateField =
      dto.name !== undefined ||
      dto.description !== undefined ||
      dto.isGlobalEnabled !== undefined ||
      dto.enabledTenantIds !== undefined;
    if (!hasUpdateField) {
      throw new SuperadminFeatureInvalidPayloadException();
    }
    const sanitizedName = dto.name !== undefined ? sanitizePlainText(dto.name).trim() : undefined;
    if (sanitizedName !== undefined && sanitizedName.length === 0) {
      throw new SuperadminFeatureInvalidPayloadException(
        'Feature flag name cannot be blank or whitespace only.',
      );
    }

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `PATCH /api/v1/superadmin/features/flags/${flagId}`,
        idempotencyKey,
        payload: { flagId, ...dto, enabledTenantIds: tenantIds },
      },
      async () => {
        const updated = await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockGlobalFlagById(session.manager, flagId);
          if (!locked) throw new SuperadminFeatureNotFoundException(flagId);
          const nextName =
            sanitizedName !== undefined
              ? sanitizedName
              : resolveFlagDisplayName(locked.config_json, locked.flag_key);
          const baseConfig =
            locked.config_json &&
            typeof locked.config_json === 'object' &&
            !Array.isArray(locked.config_json)
              ? locked.config_json
              : {};
          const nextConfig =
            sanitizedName !== undefined ? { ...baseConfig, name: nextName } : undefined;
          const nextDesc =
            dto.description !== undefined ? sanitizePlainText(dto.description) || null : undefined;
          await this.writeRepo.updateGlobalFlag(session.manager, flagId, {
            isEnabled: dto.isGlobalEnabled,
            description: nextDesc,
            configJson: nextConfig,
          });
          if (tenantIds !== undefined) {
            await this.assertActiveTenants(session.manager, tenantIds);
            await this.writeRepo.syncTenantOverrides(session.manager, locked.flag_key, tenantIds);
          }
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_FEATURES_EVENTS.FLAG_UPDATED,
            flagId,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: {
              flagId,
              flagKey: locked.flag_key,
              updatedFields: Object.keys(dto),
              canaryCount: tenantIds?.length,
            },
          });
          const reloaded = await this.readRepo.findGlobalFlagById(flagId, session.manager);
          if (!reloaded) throw new SuperadminFeatureNotFoundException(flagId);
          return reloaded;
        });
        return this.ok(
          'Feature flag updated successfully.',
          SuperadminFeaturesManagementMapper.toFlagWire(updated),
          requestId,
        );
      },
    );
  }

  /** Atomically flips a global feature flag state under SELECT ... FOR UPDATE. */
  async toggleFlag(
    flagId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentFeaturesCommandResult<FeatureFlagWire>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `POST /api/v1/superadmin/features/flags/${flagId}/toggle`,
        idempotencyKey,
        payload: { flagId, op: 'TOGGLE' },
      },
      async () => {
        const toggled = await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockGlobalFlagById(session.manager, flagId);
          if (!locked) throw new SuperadminFeatureNotFoundException(flagId);
          const nextState = !locked.is_enabled;
          await this.writeRepo.updateGlobalFlag(session.manager, flagId, { isEnabled: nextState });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_FEATURES_EVENTS.FLAG_TOGGLED,
            flagId,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { flagId, flagKey: locked.flag_key, from: locked.is_enabled, to: nextState },
          });
          const reloaded = await this.readRepo.findGlobalFlagById(flagId, session.manager);
          if (!reloaded) throw new SuperadminFeatureNotFoundException(flagId);
          return reloaded;
        });
        return this.ok(
          toggled.isGlobalEnabled
            ? 'Feature flag enabled globally.'
            : 'Feature flag disabled globally.',
          SuperadminFeaturesManagementMapper.toFlagWire(toggled),
          requestId,
        );
      },
    );
  }

  /** Soft-deletes a global flag and its per-gym overrides, returning data: null matching FE DeleteDataSchema. */
  async deleteFlag(
    flagId: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentFeaturesCommandResult<null>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: `DELETE /api/v1/superadmin/features/flags/${flagId}`,
        idempotencyKey,
        payload: { flagId, op: 'DELETE' },
      },
      async () => {
        await this.unitOfWork.execute(dataSource, async (session) => {
          const locked = await this.writeRepo.lockGlobalFlagById(session.manager, flagId);
          if (!locked) throw new SuperadminFeatureNotFoundException(flagId);
          await this.writeRepo.softDeleteFlagAndOverrides(session.manager, flagId, locked.flag_key);
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_FEATURES_EVENTS.FLAG_DELETED,
            flagId,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { flagId, flagKey: locked.flag_key },
          });
        });
        return this.ok('Feature flag deleted successfully.', null, requestId);
      },
    );
  }
}
