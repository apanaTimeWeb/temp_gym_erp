// RESPONSIBILITY: Atomic orchestrator for inquiry create, update, soft-delete, and lead conversion (Rules 8, 41, 53, 103, 106, 119).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache invalidation.
// ARCHITECTURE-EXCEPTION: Rule 75 [cohesive inquiry CRUD + atomic lead conversion + quota/blacklist guards within 1.5x cap] [2027-06-30]

import { randomBytes } from 'node:crypto';

import { ConflictException, HttpException, HttpStatus, Injectable, Logger, Optional } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { AesEncryptionService } from '@/infrastructure/encryption/aes-encryption.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import { MANAGER_INQUIRIES_PIPELINE_EVENTS } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline-events.constants';
import {
  INQUIRY_CACHE_CONFIG,
  INQUIRY_MESSAGES,
  INQUIRY_PATTERNS,
  InquiryBillingCycle,
  InquiryPaymentMethod,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-constants/manager-inquiries-pipeline.constants';
import {
  calculateSubscriptionExpiryDate,
  isPgUniqueViolation,
  isValidInquiryCivilDate,
  resolvePlanCyclePriceMinor,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-domain/manager-inquiries-pipeline.domain';
import {
  InquiryAlreadyConvertedException,
  InquiryInvalidConversionException,
  InquiryInvalidIdException,
  InquiryMemberAlreadyExistsException,
  InquiryMutationFailedException,
  InquiryNotFoundException,
  InquiryPlanNotFoundException,
  InquiryPlanPriceMissingException,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-exceptions/manager-inquiries-pipeline.exceptions';
import {
  toInquiryDomain,
  toInquiryWire,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-mappers/manager-inquiries-pipeline.mapper';
import { InquiryStatus } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/inquiry.entity';
import { ManagerInquiriesPipelineConversionRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-conversion.repository';
import { ManagerInquiriesPipelineReadRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-read.repository';
import { ManagerInquiriesPipelineWriteRepository } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-repositories/manager-inquiries-pipeline-write.repository';

import type { ConvertInquiryLeadDto } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-convert.dto';
import type { UpdateInquiryDto } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-update.dto';
import type { CreateInquiryDto } from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-dto/manager-inquiries-pipeline-write.dto';
import type {
  InquiryConvertResultWire,
  InquiryDeleteResultWire,
  InquiryWire,
} from '@/backend-manager/manager-modules/manager-inquiries-crm/inquiries-pipeline/inquiries-pipeline-types/manager-inquiries-pipeline.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating workflow orchestrator enforcing Rule 103 idempotency, row locks, outbox events, and double-entry ledger writes. */
@Injectable()
export class ManagerInquiriesPipelineOrchestratorService {
  private readonly logger = new Logger(ManagerInquiriesPipelineOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly redisCache: RedisCacheService,
    private readonly encryption: AesEncryptionService,
    private readonly readRepo: ManagerInquiriesPipelineReadRepository,
    private readonly writeRepo: ManagerInquiriesPipelineWriteRepository,
    private readonly conversionRepo: ManagerInquiriesPipelineConversionRepository,
    @Optional() private readonly masterDb?: MasterDataSourceProvider,
  ) {}

  private async assertMemberQuotaAvailable(
    tenantManager: { query: (sql: string, params?: unknown[]) => Promise<unknown> },
    gymId: string,
  ): Promise<void> {
    if (!this.masterDb) return;
    const mds = await this.masterDb.getDataSource();
    const limitRows = (await mds.query(
      `SELECT p."member_limit"
       FROM "platform_saas_subscriptions" s
       JOIN "platform_saas_plans" p ON p."id" = s."plan_id" AND p."deleted_at" IS NULL
       WHERE s."gym_id" = $1::uuid AND s."deleted_at" IS NULL AND s."status" IN ('ACTIVE','TRIAL','PAST_DUE')
       ORDER BY s."expires_at" DESC NULLS LAST, s."created_at" DESC
       LIMIT 1`,
      [gymId],
    )) as Array<{ member_limit?: number | null }>;
    let memberLimit = limitRows[0]?.member_limit;
    if (memberLimit === undefined) {
      const labelRows = (await mds.query(
        `SELECT p."member_limit"
         FROM "platform_gyms" g
         JOIN "platform_saas_plans" p ON (p."id"::text = g."plan_label" OR UPPER(p."code") = UPPER(g."plan_label") OR UPPER(p."name") = UPPER(g."plan_label")) AND p."deleted_at" IS NULL
         WHERE g."id" = $1::uuid AND g."deleted_at" IS NULL
         LIMIT 1`,
        [gymId],
      )) as Array<{ member_limit?: number | null }>;
      memberLimit = labelRows[0]?.member_limit;
    }
    if (!memberLimit || memberLimit <= 0) return;
    const countRows = (await tenantManager.query(
      `SELECT COUNT(*)::int AS "c" FROM "members" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`,
      [gymId],
    )) as Array<{ c?: number | string }>;
    const current = Number(countRows[0]?.c ?? 0);
    if (current >= memberLimit) {
      throw new ConflictException({
        message: `Member quota exceeded for current plan (${current}/${memberLimit}).`,
        error: 'CONFLICT',
        errorCode: 'INQUIRIES.QUOTA.EXCEEDED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
  }

  private assertUuid(id: string): void {
    if (!INQUIRY_PATTERNS.UUID.test(id)) throw new InquiryInvalidIdException();
  }

  private async invalidateStatsCache(gymId: string, branchId: string): Promise<void> {
    const scope = `${gymId}:${branchId}`;
    const base = this.redisCache.buildKey(INQUIRY_CACHE_CONFIG.NAMESPACE, scope, `${INQUIRY_CACHE_CONFIG.STATS_PREFIX}:all:all`);
    const verKey = this.redisCache.buildKey(INQUIRY_CACHE_CONFIG.NAMESPACE, scope, 'stats:ver');
    await this.redisCache.delMany([base]);
    await this.redisCache.set(verKey, generateUuidV4(), INQUIRY_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private rethrowKnownOrFail(error: unknown, op: string, gymId: string, requestId: string): never {
    if (error instanceof HttpException) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new InquiryMemberAlreadyExistsException();
    const pgCode =
      typeof error === 'object' && error !== null
        ? ((error as { code?: unknown; driverError?: { code?: unknown } }).code ??
          (error as { driverError?: { code?: unknown } }).driverError?.code)
        : undefined;
    if (pgCode === '23514' || pgCode === '22007' || pgCode === '22008') {
      throw new InquiryInvalidConversionException('Invalid date or constraint violation during conversion.');
    }
    this.logger.error(
      `Inquiry ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new InquiryMutationFailedException();
  }

  private canonicalizeIndianPhone(raw: string): string {
    const cleaned = raw.replace(/[\s\-()]/g, '');
    const digits = cleaned.replace(/\D/g, '');
    if (digits.length === 10) return `+91${digits}`;
    if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
    return cleaned;
  }

  private async assertNotBlacklisted(
    manager: { query: (sql: string, params?: unknown[]) => Promise<unknown> },
    gymId: string,
    branchId: string,
    phone: string,
  ): Promise<void> {
    const digits = phone.replace(/\D/g, '');
    const last10 = digits.length >= 10 ? digits.slice(-10) : null;
    const rows = (await manager.query(
      `SELECT 1
       FROM "members" m
       WHERE m."gym_id" = $1::uuid
         AND (
           ($3::text IS NOT NULL AND RIGHT(REGEXP_REPLACE(m."phone", '\\D', '', 'g'), 10) = $3::text)
           OR m."phone" = $4::text
         )
         AND (
           m."status" = 'BLACKLISTED'
           OR EXISTS (
             SELECT 1
             FROM "member_blacklist_entries" b
             WHERE b."gym_id" = $1::uuid
               AND b."member_id" = m."id"
               AND b."is_active" = true
               AND b."lifted_at" IS NULL
               AND b."deleted_at" IS NULL
               AND (
                 b."scope" = 'GLOBAL'
                 OR b."branch_id" = $2::uuid
                 OR b."assigned_branch_ids" @> jsonb_build_array($2::text)
               )
           )
         )
       LIMIT 1`,
      [gymId, branchId, last10, phone],
    )) as unknown[];
    if (Array.isArray(rows) && rows.length > 0) {
      throw new ConflictException({
        message: 'This phone number is blacklisted and cannot be registered.',
        error: 'CONFLICT',
        errorCode: 'INQUIRIES.LEAD.BLACKLISTED',
        statusCode: HttpStatus.CONFLICT,
      });
    }
  }

  /** Creates a new branch-scoped inquiry atomically with outbox event and audit log. */
  async createInquiry(
    actor: AuthenticatedActor,
    dto: CreateInquiryDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<InquiryWire>>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: 'POST /api/v1/manager/inquiries', idempotencyKey, payload: dto },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const status = dto.status ?? InquiryStatus.NEW;
            if (status === InquiryStatus.CONVERTED) {
              throw new InquiryInvalidConversionException('Inquiries cannot be created directly in CONVERTED status.');
            }
            const canonicalPhone = this.canonicalizeIndianPhone(dto.phone);
            await this.assertNotBlacklisted(session.manager, gymId, branchId, canonicalPhone);
            const id = await this.writeRepo.insertInquiry(session.manager, {
              gymId, branchId, fullName: dto.name, phone: canonicalPhone, email: dto.email ?? null,
              interest: dto.interest, source: dto.source ?? null, notes: dto.notes ?? null,
              followUpDate: dto.followUpDate ?? null, followUpLogs: dto.followUpLogs ?? [], status,
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_INQUIRIES_PIPELINE_EVENTS.CREATED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId, oldValue: null,
              newValue: { status, interest: dto.interest, source: dto.source ?? null },
              eventPayload: { inquiryId: id, status, interest: dto.interest },
            });
            const row = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!row) throw new InquiryMutationFailedException();
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            return toInquiryWire(toInquiryDomain(row));
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: INQUIRY_MESSAGES.CREATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Partially updates an inquiry under pessimistic row lock with idempotent CONVERTED compatibility. */
  async updateInquiry(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateInquiryDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<InquiryWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `PATCH /api/v1/manager/inquiries/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new InquiryNotFoundException();
            if (locked.status === InquiryStatus.CONVERTED || locked.convertedMemberId) {
              throw new InquiryAlreadyConvertedException();
            }
            if (dto.status === InquiryStatus.CONVERTED) {
              throw new InquiryInvalidConversionException('Use the convert endpoint to mark an inquiry as CONVERTED.');
            }
            const patchPhone = dto.phone !== undefined ? this.canonicalizeIndianPhone(dto.phone) : undefined;
            if (patchPhone !== undefined) {
              await this.assertNotBlacklisted(session.manager, gymId, branchId, patchPhone);
            }
            const patch = {
              ...(dto.name !== undefined && dto.name !== locked.fullName ? { fullName: dto.name } : {}),
              ...(patchPhone !== undefined && patchPhone !== locked.phone ? { phone: patchPhone } : {}),
              ...(dto.email !== undefined && dto.email !== locked.email ? { email: dto.email } : {}),
              ...(dto.interest !== undefined && dto.interest !== locked.interest ? { interest: dto.interest } : {}),
              ...(dto.status !== undefined && dto.status !== locked.status ? { status: dto.status } : {}),
              ...(dto.source !== undefined && dto.source !== locked.source ? { source: dto.source } : {}),
              ...(dto.notes !== undefined && dto.notes !== locked.notes ? { notes: dto.notes } : {}),
              ...(dto.followUpDate !== undefined && dto.followUpDate !== (locked.followUpDate ? String(locked.followUpDate).slice(0, 10) : null) ? { followUpDate: dto.followUpDate } : {}),
              ...(dto.followUpLogs !== undefined && JSON.stringify(dto.followUpLogs) !== JSON.stringify(locked.followUpLogs ?? []) ? { followUpLogs: dto.followUpLogs } : {}),
            };
            if (Object.keys(patch).length > 0) {
              const affected = await this.writeRepo.updateInquiryById(session.manager, gymId, branchId, id, patch);
              if (affected === 0) throw new InquiryNotFoundException();
              await this.writeRepo.recordEventAndAudit(session.manager, {
                eventName: MANAGER_INQUIRIES_PIPELINE_EVENTS.UPDATED, gymId, branchId, aggregateId: id,
                actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
                oldValue: { status: locked.status }, newValue: { status: dto.status ?? locked.status },
                eventPayload: { inquiryId: id, status: dto.status ?? locked.status },
              });
              session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            }
            const updated = await this.readRepo.findById(gymId, branchId, id, session.manager);
            if (!updated) throw new InquiryNotFoundException();
            return toInquiryWire(toInquiryDomain(updated));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: INQUIRY_MESSAGES.UPDATED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'update', gymId, requestId);
        }
      },
    );
  }

  /** Soft-deletes an inquiry atomically with outbox event and audit log (Rule 29). */
  async deleteInquiry(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<InquiryDeleteResultWire>>> {
    this.assertUuid(id);
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `DELETE /api/v1/manager/inquiries/${id}`, idempotencyKey, payload: { id } },
      async () => {
        try {
          await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new InquiryNotFoundException();
            if (locked.status === InquiryStatus.CONVERTED || locked.convertedMemberId) {
              throw new InquiryAlreadyConvertedException();
            }
            const affected = await this.writeRepo.softDeleteById(session.manager, gymId, branchId, id);
            if (affected === 0) throw new InquiryNotFoundException();
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_INQUIRIES_PIPELINE_EVENTS.DELETED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status }, newValue: { deleted: true },
              eventPayload: { inquiryId: id },
            });
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
          });
          return { statusCode: HttpStatus.OK, body: { success: true, message: INQUIRY_MESSAGES.DELETED, data: { id }, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'delete', gymId, requestId);
        }
      },
    );
  }

  /** Atomically converts an inquiry into a member + subscription + optional paid payment & balanced double-entry ledger journal. */
  async convertLead(
    actor: AuthenticatedActor,
    id: string,
    dto: ConvertInquiryLeadDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBody<InquiryConvertResultWire>>> {
    this.assertUuid(id);
    if (dto.billingCycle === InquiryBillingCycle.CUSTOM && !dto.customDays) {
      throw new InquiryInvalidConversionException('Custom billing cycle requires customDays.');
    }
    if (dto.billingCycle !== InquiryBillingCycle.CUSTOM && dto.customDays !== undefined) {
      throw new InquiryInvalidConversionException('customDays is allowed only when billingCycle is CUSTOM.');
    }

    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      { dataSource: ds, actorId: actor.userId, tenantScope: `${gymId}:${branchId}`, endpoint: `POST /api/v1/manager/inquiries/${id}/convert`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const data = await this.unitOfWork.execute(ds, async (session) => {
            const locked = await this.writeRepo.lockActiveById(session.manager, gymId, branchId, id);
            if (!locked) throw new InquiryNotFoundException();
            if (locked.status === InquiryStatus.CONVERTED || locked.convertedMemberId) {
              throw new InquiryAlreadyConvertedException();
            }
            const canonicalPhone = this.canonicalizeIndianPhone(dto.phone);
            await this.assertNotBlacklisted(session.manager, gymId, branchId, canonicalPhone);
            await this.assertNotBlacklisted(session.manager, gymId, branchId, this.canonicalizeIndianPhone(locked.phone ?? ''));
            const phoneDigits = canonicalPhone.replace(/\D/g, '');
            const dupRows = (await session.manager.query(
              `SELECT 1 FROM "members"
               WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL
                 AND (
                   ($3::text IS NOT NULL AND RIGHT(REGEXP_REPLACE("phone", '\\D', '', 'g'), 10) = $3::text)
                   OR "phone" = $4::text
                 )
               LIMIT 1`,
              [gymId, branchId, phoneDigits.length >= 10 ? phoneDigits.slice(-10) : null, canonicalPhone],
            )) as unknown[];
            if (Array.isArray(dupRows) && dupRows.length > 0) {
              throw new InquiryMemberAlreadyExistsException();
            }

            const plan = await this.readRepo.findActivePlanById(session.manager, gymId, dto.planId);
            if (!plan) throw new InquiryPlanNotFoundException();
            await this.assertMemberQuotaAvailable(session.manager, gymId);
            const totalMinor = resolvePlanCyclePriceMinor(plan, dto.billingCycle);
            if (totalMinor <= 0) throw new InquiryPlanPriceMissingException();

            const paidMinor = dto.paidAmountMinor ?? 0;
            if (paidMinor > totalMinor) {
              throw new InquiryInvalidConversionException('paidAmountMinor cannot exceed authoritative plan price.');
            }
            const dueMinor = totalMinor - paidMinor;
            if (!isValidInquiryCivilDate(dto.joinDate)) {
              throw new InquiryInvalidConversionException('joinDate must be a valid calendar date (YYYY-MM-DD).');
            }
            if (dto.expiryDate !== undefined) {
              if (!isValidInquiryCivilDate(dto.expiryDate)) {
                throw new InquiryInvalidConversionException('expiryDate must be a valid calendar date (YYYY-MM-DD).');
              }
              if (dto.expiryDate < dto.joinDate) {
                throw new InquiryInvalidConversionException('expiryDate cannot be before joinDate.');
              }
            }
            const currency = dto.currency ?? plan.currency;
            const endDate = dto.expiryDate ?? calculateSubscriptionExpiryDate(dto.joinDate, dto.billingCycle, dto.customDays);
            const memberCode = `MEM-${dto.joinDate.replace(/-/g, '')}-${randomBytes(4).toString('hex').toUpperCase()}`;
            const aadhaarEncrypted = dto.aadhaar ? this.encryption.encrypt(dto.aadhaar) : null;

            const memberId = await this.conversionRepo.insertMember(session.manager, {
              gymId, branchId, memberCode, fullName: dto.name, email: dto.email ?? null, phone: canonicalPhone,
              gender: dto.gender, joinedDate: dto.joinDate, address: dto.address ?? null, aadhaarEncrypted,
              medicalHistory: dto.medicalHistory ?? null, referralSource: locked.source,
              cachedDueMinor: dueMinor, cachedPaidMinor: paidMinor, currency, addedBy: actor.userId,
            });
            const subscriptionId = await this.conversionRepo.insertSubscription(session.manager, {
              gymId, branchId, memberId, planId: plan.id, totalMinor, paidMinor, dueMinor, currency,
              startDate: dto.joinDate, endDate,
            });
            if (paidMinor > 0) {
              await this.conversionRepo.insertPaymentAndBalancedLedger(session.manager, {
                gymId, branchId, memberId, subscriptionId, planId: plan.id, amountMinor: paidMinor,
                currency, method: dto.paymentMethod ?? InquiryPaymentMethod.CASH,
                notes: `Initial payment from inquiry ${id}`,
              });
            }
            await this.writeRepo.markConvertedById(session.manager, gymId, branchId, id, memberId, plan.id);
            await this.writeRepo.recordEventAndAudit(session.manager, {
              eventName: MANAGER_INQUIRIES_PIPELINE_EVENTS.CONVERTED, gymId, branchId, aggregateId: id,
              actorId: actor.userId, actorRole: actor.role, correlationId: requestId,
              oldValue: { status: locked.status },
              newValue: { status: InquiryStatus.CONVERTED, convertedMemberId: memberId, planId: plan.id, paidMinor, dueMinor, currency },
              eventPayload: { inquiryId: id, memberId, subscriptionId, planId: plan.id, totalMinor, paidMinor, dueMinor, currency },
            });
            session.onAfterCommit(() => this.invalidateStatsCache(gymId, branchId));
            return { memberId };
          });
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: INQUIRY_MESSAGES.CONVERTED, data, requestId } };
        } catch (error) {
          this.rethrowKnownOrFail(error, 'convert', gymId, requestId);
        }
      },
    );
  }
}
