// RESPONSIBILITY: Orchestrates gym CRUD, stats, Rule 39 provisioning transitions, AES-256 PII encryption, and idempotency (Rules 8A.1, 8B, 39, 53, 103).
// FLOW: Query/Command controllers -> SuperadminGymsOrchestratorService -> ReadRepo / IdempotencyService / UnitOfWork / WriteRepo.

import { HttpStatus, Injectable } from '@nestjs/common';

import { TenantDbLifecycleStatus } from '@/core/constants/auth.roles.constants';
import { normalizeEmail, normalizePhone, sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  GymAccessStatus,
  GymBillingCycle,
  GymSubscriptionState,
  SUPERADMIN_GYMS_EVENTS,
  TENANT_DB_IDENTIFIER_PATTERN,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';
import {
  SuperadminGymDuplicateException,
  SuperadminGymInvalidDbNameException,
  SuperadminGymInvalidTransitionException,
  SuperadminGymNotFoundException,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-exceptions/superadmin-gyms-directory.exceptions';
import { SuperadminGymMapper } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-mappers/superadmin-gym.mapper';
import { SuperadminGymsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-read.repository';
import { SuperadminGymsWriteRepository } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/superadmin-gyms-write.repository';

import type { SuperadminGymCreateDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-create.dto';
import type {
  SuperadminGymProvisionDto,
  SuperadminGymStatusDto,
  SuperadminGymUpdateDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gym-mutations.dto';
import type { SuperadminGymsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-dto/superadmin-gyms-list-query.dto';
import type { PlatformGymEntity } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-repositories/platform-gym.entity';
import type {
  IdempotentGymCommandResult,
  SuperadminGymStatsPayload,
  SuperadminGymWireRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-types/superadmin-gyms-directory.types';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Orchestrator owning platform gym registry reads, creation, status updates, and Rule 39 transitions. */
@Injectable()
export class SuperadminGymsOrchestratorService {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly tenantContext: TenantContextService,
    private readonly encryption: AesEncryptionService,
    private readonly readRepo: SuperadminGymsReadRepository,
    private readonly writeRepo: SuperadminGymsWriteRepository,
  ) {}

  /** Returns paginated sanitized gym records and PaginationMeta. */
  async listGyms(
    query: SuperadminGymsListQueryDto,
  ): Promise<{ data: SuperadminGymWireRecord[]; meta: PaginationMeta }> {
    const result = await this.readRepo.listGyms(query);
    return {
      data: result.items.map((item) => SuperadminGymMapper.toWire(item)),
      meta: result.meta,
    };
  }

  /** Returns aggregate counts matching GymStatsSchema. */
  async getStats(): Promise<SuperadminGymStatsPayload> {
    return this.readRepo.getStats();
  }

  /** Fetches a single sanitized gym record or throws 404. */
  async getGymById(gymId: string): Promise<SuperadminGymWireRecord> {
    const gym = await this.readRepo.findActiveById(gymId);
    if (!gym) {
      throw new SuperadminGymNotFoundException(gymId);
    }
    return SuperadminGymMapper.toWire(gym);
  }

  /** Creates a gym tenant idempotently with encrypted Aadhaar, lifecycle event, outbox, and audit log. */
  async createGym(
    dto: SuperadminGymCreateDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotentGymCommandResult<SuperadminGymWireRecord>> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.masterDb.getDataSource();
    const slug = this.normalizeSlug(dto.tenantSlug ?? dto.gymName);
    const dbName = `tenant_${slug.replace(/-/g, '_')}`.slice(0, 63);
    if (!TENANT_DB_IDENTIFIER_PATTERN.test(dbName)) {
      throw new SuperadminGymInvalidDbNameException();
    }

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: 'PLATFORM_SCOPED',
        endpoint: 'POST /api/v1/superadmin/gyms',
        idempotencyKey,
        payload: { ...dto, aadharNumber: dto.aadharNumber ? '[REDACTED]' : undefined },
      },
      async () => {
        if (await this.readRepo.existsByUniqueIdentifiers(slug, dbName)) {
          throw new SuperadminGymDuplicateException(
            `Gym slug "${slug}" or database "${dbName}" already exists.`,
          );
        }
        const isTrial = (dto.startType ?? 'TRIAL') === 'TRIAL';
        const trialDays = dto.trialDays ?? 14;
        const created = await this.unitOfWork.execute(dataSource, async (session) => {
          const gym = await this.writeRepo.createGym(session.manager, {
            code: `GYM-${generateUuidV4().slice(0, 8).toUpperCase()}`,
            slug,
            gymName: sanitizePlainText(dto.gymName),
            dbName,
            ownerName: sanitizePlainText(dto.ownerName),
            ownerEmail: normalizeEmail(dto.adminEmail),
            phone: normalizePhone(dto.phone),
            currency: dto.currency ?? 'INR',
            timezone: dto.timezone ?? 'Asia/Kolkata',
            billingCycle: dto.billingCycle ?? GymBillingCycle.MONTHLY,
            accessStatus: GymAccessStatus.ACTIVE,
            subscriptionState: isTrial ? GymSubscriptionState.TRIAL : GymSubscriptionState.ACTIVE,
            provisioningStatus: TenantDbLifecycleStatus.REQUESTED,
            planLabel: sanitizePlainText(dto.planId ?? (isTrial ? 'TRIAL' : 'PRO')),
            memberCount: dto.memberCount ?? 0,
            monthlyRevenueMinor: 0,
            city: dto.city ? sanitizePlainText(dto.city) : null,
            state: dto.state ? sanitizePlainText(dto.state) : null,
            address: dto.address ? sanitizePlainText(dto.address) : null,
            postalCode: dto.postalCode ? sanitizePlainText(dto.postalCode) : null,
            gstNumber: dto.gstNumber ? sanitizePlainText(dto.gstNumber) : null,
            aadhaarEncrypted: dto.aadharNumber ? this.encryption.encrypt(dto.aadharNumber) : null,
            trialEndsAt: isTrial ? new Date(Date.now() + trialDays * 86_400_000) : null,
          });
          await this.writeRepo.appendLifecycleEvent(session.manager, {
            gymId: gym.id,
            eventType: 'PROVISIONED',
            fromValue: null,
            toValue: gym.provisioningStatus,
            reason: 'Gym tenant registered',
            note: null,
            actorId: actor.userId,
            actorName: actor.role,
          });
          await this.writeRepo.recordEventAndAudit(session.manager, {
            eventName: SUPERADMIN_GYMS_EVENTS.CREATED,
            gymId: gym.id,
            actorId: actor.userId,
            actorRole: actor.role,
            correlationId: requestId,
            payload: { gymId: gym.id, code: gym.code, slug: gym.slug, dbName: gym.dbName },
          });
          return gym;
        });

        return {
          statusCode: HttpStatus.CREATED,
          body: {
            success: true as const,
            message: 'Gym tenant created successfully.',
            data: SuperadminGymMapper.toWire(created),
            requestId,
          },
        };
      },
    );
  }

  /** Updates mutable metadata fields and records an immutable lifecycle event + outbox entry. */
  async updateGym(gymId: string, dto: SuperadminGymUpdateDto): Promise<SuperadminGymWireRecord> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const existing = await this.readRepo.findActiveById(gymId);
    if (!existing) {
      throw new SuperadminGymNotFoundException(gymId);
    }

    const patch: QueryDeepPartialEntity<PlatformGymEntity> = {};
    if (dto.gymName !== undefined) patch.gymName = sanitizePlainText(dto.gymName);
    if (dto.ownerName !== undefined) patch.ownerName = sanitizePlainText(dto.ownerName);
    if (dto.phone !== undefined) patch.phone = normalizePhone(dto.phone);
    if (dto.planId !== undefined) patch.planLabel = sanitizePlainText(dto.planId);
    if (dto.memberCount !== undefined) patch.memberCount = dto.memberCount;
    if (dto.city !== undefined) patch.city = sanitizePlainText(dto.city);
    if (dto.state !== undefined) patch.state = sanitizePlainText(dto.state);
    if (dto.address !== undefined) patch.address = sanitizePlainText(dto.address);
    if (dto.postalCode !== undefined) patch.postalCode = sanitizePlainText(dto.postalCode);
    if (dto.gstNumber !== undefined) patch.gstNumber = sanitizePlainText(dto.gstNumber);

    const dataSource = await this.masterDb.getDataSource();
    const updated = await this.unitOfWork.execute(dataSource, async (session) => {
      const row = await this.writeRepo.updateGymFields(session.manager, gymId, patch);
      if (!row) throw new SuperadminGymNotFoundException(gymId);
      await this.writeRepo.appendLifecycleEvent(session.manager, {
        gymId,
        eventType: 'DETAILS_UPDATED',
        fromValue: existing.gymName,
        toValue: row.gymName,
        reason: null,
        note: null,
        actorId: actor.userId,
        actorName: actor.role,
      });
      await this.writeRepo.recordEventAndAudit(session.manager, {
        eventName: SUPERADMIN_GYMS_EVENTS.UPDATED,
        gymId,
        actorId: actor.userId,
        actorRole: actor.role,
        correlationId: requestId,
        payload: { gymId, fields: Object.keys(patch) },
      });
      return row;
    });
    return SuperadminGymMapper.toWire(updated);
  }

  /** Mutates explicit accessStatus and/or subscriptionState axes with lifecycle trail. */
  async updateStatus(gymId: string, dto: SuperadminGymStatusDto): Promise<SuperadminGymWireRecord> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const existing = await this.readRepo.findActiveById(gymId);
    if (!existing) throw new SuperadminGymNotFoundException(gymId);

    const patch: QueryDeepPartialEntity<PlatformGymEntity> = {};
    if (dto.accessStatus) patch.accessStatus = dto.accessStatus;
    if (dto.subscriptionState) patch.subscriptionState = dto.subscriptionState;

    const dataSource = await this.masterDb.getDataSource();
    const updated = await this.unitOfWork.execute(dataSource, async (session) => {
      const row = await this.writeRepo.updateGymFields(session.manager, gymId, patch);
      if (!row) throw new SuperadminGymNotFoundException(gymId);
      await this.writeRepo.appendLifecycleEvent(session.manager, {
        gymId,
        eventType: dto.accessStatus ? 'ACCESS_CHANGE' : 'STATUS_CHANGE',
        fromValue: `${existing.accessStatus}/${existing.subscriptionState}`,
        toValue: `${row.accessStatus}/${row.subscriptionState}`,
        reason: dto.reason ? sanitizePlainText(dto.reason) : null,
        note: dto.note ? sanitizePlainText(dto.note) : null,
        actorId: actor.userId,
        actorName: actor.role,
      });
      await this.writeRepo.recordEventAndAudit(session.manager, {
        eventName: SUPERADMIN_GYMS_EVENTS.STATUS_CHANGED,
        gymId,
        actorId: actor.userId,
        actorRole: actor.role,
        correlationId: requestId,
        payload: { accessStatus: row.accessStatus, subscriptionState: row.subscriptionState },
      });
      return row;
    });
    return SuperadminGymMapper.toWire(updated);
  }

  /** Executes validated Rule 39 tenant database provisioning state transition. */
  async transitionProvisioning(dto: SuperadminGymProvisionDto): Promise<SuperadminGymWireRecord> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const existing = await this.readRepo.findActiveById(dto.gymId);
    if (!existing) throw new SuperadminGymNotFoundException(dto.gymId);
    if (!existing.canTransitionProvisioningTo(dto.targetStatus)) {
      throw new SuperadminGymInvalidTransitionException(
        existing.provisioningStatus,
        dto.targetStatus,
      );
    }

    const attemptId = generateUuidV4();
    const dataSource = await this.masterDb.getDataSource();
    const updated = await this.unitOfWork.execute(dataSource, async (session) => {
      const row = await this.writeRepo.updateGymFields(session.manager, dto.gymId, {
        provisioningStatus: dto.targetStatus,
      });
      if (!row) throw new SuperadminGymNotFoundException(dto.gymId);
      await this.writeRepo.appendLifecycleEvent(session.manager, {
        gymId: dto.gymId,
        eventType: 'PROVISION_TRANSITION',
        fromValue: existing.provisioningStatus,
        toValue: dto.targetStatus,
        reason: null,
        note: dto.note ? sanitizePlainText(dto.note) : null,
        actorId: actor.userId,
        actorName: actor.role,
        attemptId,
      });
      await this.writeRepo.recordEventAndAudit(session.manager, {
        eventName: SUPERADMIN_GYMS_EVENTS.PROVISION_TRANSITIONED,
        gymId: dto.gymId,
        actorId: actor.userId,
        actorRole: actor.role,
        correlationId: requestId,
        payload: { from: existing.provisioningStatus, to: dto.targetStatus, attemptId },
      });
      return row;
    });
    return SuperadminGymMapper.toWire(updated);
  }

  /** Soft-deletes a gym tenant record and appends immutable DELETED lifecycle event. */
  async deleteGym(gymId: string): Promise<null> {
    const actor = this.tenantContext.requireActor();
    const requestId = this.tenantContext.getRequestId();
    const existing = await this.readRepo.findActiveById(gymId);
    if (!existing) throw new SuperadminGymNotFoundException(gymId);

    const dataSource = await this.masterDb.getDataSource();
    await this.unitOfWork.execute(dataSource, async (session) => {
      await this.writeRepo.softDeleteGym(session.manager, gymId);
      await this.writeRepo.appendLifecycleEvent(session.manager, {
        gymId,
        eventType: 'DELETED',
        fromValue: existing.accessStatus,
        toValue: 'SOFT_DELETED',
        reason: 'Deleted by SUPERADMIN',
        note: null,
        actorId: actor.userId,
        actorName: actor.role,
      });
      await this.writeRepo.recordEventAndAudit(session.manager, {
        eventName: SUPERADMIN_GYMS_EVENTS.DELETED,
        gymId,
        actorId: actor.userId,
        actorRole: actor.role,
        correlationId: requestId,
        payload: { gymId, code: existing.code },
      });
    });
    return null;
  }

  private normalizeSlug(raw: string): string {
    return raw
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 50);
  }
}
