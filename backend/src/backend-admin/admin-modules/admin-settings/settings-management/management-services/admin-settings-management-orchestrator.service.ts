// RESPONSIBILITY: Orchestrates idempotent, encrypted settings mutations inside UnitOfWork with audit & outbox (Rules 8A.1, 8B, 53, 103, 106).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork -> WriteRepo + ReadRepo -> post-commit cache invalidation.

import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SETTINGS_CACHE_CONFIG,
  SETTINGS_SECRET_STORAGE_KEYS,
  SETTINGS_SECTION_KEYS,
  type SettingsSectionKey,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';
import { sanitizeSectionPatch } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-domain/admin-settings-management.domain';
import {
  AdminSettingsEmptyPayloadException,
  AdminSettingsInvalidAppStoreUrlException,
  AdminSettingsInvalidWebhookUrlException,
  AdminSettingsTwoFactorReadOnlyException,
  AdminSettingsUpdateFailedException,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-exceptions/admin-settings-management.exceptions';
import { mapSettingRowsToPayload } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-mappers/admin-settings-management.mapper';
import { AdminSettingsManagementReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-read.repository';
import { AdminSettingsManagementWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-repositories/admin-settings-management-write.repository';
import {
  fingerprintSecretForIdempotency,
  isMaskedSecretPlaceholder,
  isSafeAppStoreUrl,
  isSafeWebhookUrl,
  redactSettingsSnapshot,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-services/admin-settings-management-security.utils';

import type { AdminSettingsUpdateDto } from '@/backend-admin/admin-modules/admin-settings/settings-management/management-dto/admin-settings-management-request.dto';
import type {
  IdempotentSettingsResult,
  RawTenantSettingRow,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-types/admin-settings-management.types';

const SECRET_FIELD_MAP: Readonly<Record<string, { plainKey: string; storageKey: string }>> = {
  integration: {
    plainKey: 'apiKey',
    storageKey: SETTINGS_SECRET_STORAGE_KEYS.API_KEY_ENCRYPTED,
  },
  payment: {
    plainKey: 'razorpayWebhookSecret',
    storageKey: SETTINGS_SECRET_STORAGE_KEYS.WEBHOOK_SECRET_ENCRYPTED,
  },
};

/** Transactional command orchestrator enforcing Rule 103 idempotency, AES-256-GCM secrets, and redacted auditing. */
@Injectable()
export class AdminSettingsManagementOrchestratorService {
  private readonly logger = new Logger(AdminSettingsManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly encryption: AesEncryptionService,
    private readonly redisCache: RedisCacheService,
    private readonly readRepo: AdminSettingsManagementReadRepository,
    private readonly writeRepo: AdminSettingsManagementWriteRepository,
  ) {}

  /** Applies one or more partial settings sections atomically with UUIDv4 idempotency protection. */
  async updateSettings(
    dto: AdminSettingsUpdateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentSettingsResult> {
    const actor = this.tenantContext.requireActor();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const updatedSections = this.extractAndValidateSections(dto);
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const cacheKey = this.redisCache.buildKey(
      SETTINGS_CACHE_CONFIG.NAMESPACE,
      gymId,
      SETTINGS_CACHE_CONFIG.KEY_SETTINGS,
    );

    const safePayload = this.buildIdempotencyPayload(dto, updatedSections);

    try {
      return await this.idempotency.executeOnce(
        {
          dataSource,
          actorId: actor.userId,
          tenantScope: `GYM:${gymId}`,
          endpoint: 'POST /api/v1/admin/settings/updateSettings',
          idempotencyKey,
          payload: safePayload,
        },
        async () => {
          const responsePayload = await this.unitOfWork.execute(dataSource, async (session) => {
            const lockedRows = await this.writeRepo.lockActiveSections(
              session.manager,
              gymId,
              updatedSections,
            );
            const rowByKey = new Map<string, RawTenantSettingRow>(
              lockedRows.map((row) => [row.setting_key, row]),
            );
            const currentTz = rowByKey.get('general')?.business_timezone ?? 'Asia/Kolkata';
            const nextTz =
              typeof dto.general?.timezone === 'string' ? dto.general.timezone : currentTz;

            const oldSnapshot: Record<string, unknown> = {};
            const newSnapshot: Record<string, unknown> = {};

            for (const sectionKey of updatedSections) {
              const rawPatch = (dto[sectionKey] ?? {}) as Record<string, unknown>;
              const existingJson = this.asRecord(rowByKey.get(sectionKey)?.setting_value_json);
              oldSnapshot[sectionKey] = redactSettingsSnapshot(existingJson);

              const nextJson = this.mergeSectionJson(sectionKey, existingJson, rawPatch);
              await this.writeRepo.upsertSection(
                session.manager,
                gymId,
                sectionKey,
                nextJson,
                nextTz,
              );
              newSnapshot[sectionKey] = redactSettingsSnapshot(nextJson);
            }

            if (dto.general?.timezone) {
              await this.writeRepo.syncBusinessTimezone(session.manager, gymId, nextTz);
            }

            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId,
              actorId: actor.userId,
              actorRole: actor.role,
              correlationId: requestId,
              updatedSections,
              oldSnapshot,
              newSnapshot,
            });

            // Rule 106: invalidate cache strictly AFTER DB transaction commits.
            session.onAfterCommit(async () => {
              await this.redisCache.delMany([cacheKey]);
            });

            const freshRows = await this.readRepo.findAllActiveByGym(gymId, session.manager);
            return mapSettingRowsToPayload(freshRows, (cipher) => this.encryption.decrypt(cipher));
          });

          return {
            statusCode: HttpStatus.OK,
            body: {
              success: true as const,
              message: 'Settings updated successfully.',
              data: responsePayload,
              requestId,
            },
          };
        },
      );
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }
      this.logger.error(
        `Settings update failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
      );
      throw new AdminSettingsUpdateFailedException();
    }
  }

  private extractAndValidateSections(dto: AdminSettingsUpdateDto): SettingsSectionKey[] {
    const rawGeneral = dto.general as unknown as Record<string, unknown> | undefined;
    if (rawGeneral && Object.prototype.hasOwnProperty.call(rawGeneral, 'twoFactorAuth')) {
      throw new AdminSettingsTwoFactorReadOnlyException();
    }

    const active: SettingsSectionKey[] = [];
    for (const key of SETTINGS_SECTION_KEYS) {
      const section = dto[key];
      if (!section || typeof section !== 'object') {
        continue;
      }
      const hasDefinedField = Object.values(section).some((val) => val !== undefined);
      if (hasDefinedField) {
        active.push(key);
      }
    }
    if (active.length === 0) {
      throw new AdminSettingsEmptyPayloadException();
    }

    if (dto.integration?.appStoreLink !== undefined && !isSafeAppStoreUrl(dto.integration.appStoreLink)) {
      throw new AdminSettingsInvalidAppStoreUrlException('integration.appStoreLink');
    }
    if (dto.integration?.playStoreLink !== undefined && !isSafeAppStoreUrl(dto.integration.playStoreLink)) {
      throw new AdminSettingsInvalidAppStoreUrlException('integration.playStoreLink');
    }
    if (dto.integration?.webhookUrl !== undefined && !isSafeWebhookUrl(dto.integration.webhookUrl)) {
      throw new AdminSettingsInvalidWebhookUrlException();
    }
    return active;
  }

  private buildIdempotencyPayload(
    dto: AdminSettingsUpdateDto,
    sections: readonly SettingsSectionKey[],
  ): Record<string, unknown> {
    const hashed: Record<string, unknown> = {};
    for (const key of sections) {
      const section = { ...(dto[key] as Record<string, unknown>) };
      if (key === 'integration' && typeof section.apiKey === 'string') {
        section.apiKey = fingerprintSecretForIdempotency(section.apiKey);
      }
      if (key === 'payment' && typeof section.razorpayWebhookSecret === 'string') {
        section.razorpayWebhookSecret = fingerprintSecretForIdempotency(
          section.razorpayWebhookSecret,
        );
      }
      hashed[key] = section;
    }
    return hashed;
  }

  private mergeSectionJson(
    sectionKey: SettingsSectionKey,
    existingJson: Record<string, unknown>,
    rawPatch: Record<string, unknown>,
  ): Record<string, unknown> {
    const sanitized = sanitizeSectionPatch(sectionKey, rawPatch);
    const merged: Record<string, unknown> = { ...existingJson };
    const secretSpec = SECRET_FIELD_MAP[sectionKey];

    for (const [key, value] of Object.entries(sanitized)) {
      if (sectionKey === 'general' && key === 'twoFactorAuth') {
        continue;
      }
      if (secretSpec && key === secretSpec.plainKey && typeof value === 'string') {
        if (isMaskedSecretPlaceholder(value)) {
          continue;
        }
        if (value === '') {
          delete merged[secretSpec.storageKey];
        } else {
          merged[secretSpec.storageKey] = this.encryption.encrypt(value);
        }
        delete merged[secretSpec.plainKey];
        continue;
      }
      merged[key] = value;
    }

    if (sectionKey === 'general') {
      merged.twoFactorAuth = existingJson.twoFactorAuth === true;
    }
    return merged;
  }

  private asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  }
}
