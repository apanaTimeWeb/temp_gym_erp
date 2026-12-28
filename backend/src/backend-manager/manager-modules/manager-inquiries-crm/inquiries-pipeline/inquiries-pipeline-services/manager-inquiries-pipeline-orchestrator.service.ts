// RESPONSIBILITY: Atomic orchestrator for inquiry create, update, soft-delete, and lead conversion (Rules 8, 41, 53, 103, 106, 119).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TX + outbox + audit) -> onAfterCommit cache invalidation.

import { randomBytes } from 'node:crypto';

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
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
  ) {}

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
    if (
      error instanceof InquiryInvalidIdException ||
      error instanceof InquiryInvalidConversionException ||
      error instanceof InquiryNotFoundException ||
      error instanceof InquiryPlanNotFoundException ||
      error instanceof InquiryPlanPriceMissingException ||
      error instanceof InquiryAlreadyConvertedException ||
      error instanceof InquiryMemberAlreadyExistsException
    ) {
      throw error;
    }
    if (isPgUniqueViolation(error)) throw new InquiryMemberAlreadyExistsException();
    this.logger.error(
      `Inquiry ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
    );
    throw new InquiryMutationFailedException();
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
            const id = await this.writeRepo.insertInquiry(session.manager, {
              gymId, branchId, fullName: dto.name, phone: dto.phone, email: dto.email ?? null,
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
            const patch = {
              ...(dto.name !== undefined ? { fullName: dto.name } : {}),
              ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
              ...(dto.email !== undefined ? { email: dto.email } : {}),
              ...(dto.interest !== undefined ? { interest: dto.interest } : {}),
              ...(dto.status !== undefined ? { status: dto.status } : {}),
              ...(dto.source !== undefined ? { source: dto.source } : {}),
              ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
              ...(dto.followUpDate !== undefined ? { followUpDate: dto.followUpDate } : {}),
              ...(dto.followUpLogs !== undefined ? { followUpLogs: dto.followUpLogs } : {}),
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

            const plan = await this.readRepo.findActivePlanById(session.manager, gymId, dto.planId);
            if (!plan) throw new InquiryPlanNotFoundException();
            const totalMinor = resolvePlanCyclePriceMinor(plan, dto.billingCycle);
            if (totalMinor <= 0) throw new InquiryPlanPriceMissingException();

            const paidMinor = dto.paidAmountMinor ?? 0;
            if (paidMinor > totalMinor) {
              throw new InquiryInvalidConversionException('paidAmountMinor cannot exceed authoritative plan price.');
            }
            const dueMinor = totalMinor - paidMinor;
            const currency = dto.currency ?? plan.currency;
            const endDate = dto.expiryDate ?? calculateSubscriptionExpiryDate(dto.joinDate, dto.billingCycle, dto.customDays);
            const memberCode = `MEM-${dto.joinDate.replace(/-/g, '')}-${randomBytes(4).toString('hex').toUpperCase()}`;
            const aadhaarEncrypted = dto.aadhaar ? this.encryption.encrypt(dto.aadhaar) : null;

            const memberId = await this.conversionRepo.insertMember(session.manager, {
              gymId, branchId, memberCode, fullName: dto.name, email: dto.email ?? null, phone: dto.phone,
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
