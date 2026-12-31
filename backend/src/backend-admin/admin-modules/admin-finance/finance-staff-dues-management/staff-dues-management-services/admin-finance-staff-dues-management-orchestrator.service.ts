// RESPONSIBILITY: Atomic orchestrator for POST /api/v1/admin/hr/dues/pay with Rule 103 idempotency, FIFO FOR UPDATE locking, outbox event, and afterCommit cache bump (Rules 0A.2, 50, 103, 106, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(FIFO staff_dues + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  STAFF_DUES_CACHE_CONFIG,
  STAFF_DUES_EVENTS,
  STAFF_DUES_LIMITS,
  STAFF_DUES_MESSAGES,
  STAFF_DUES_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-constants/admin-finance-staff-dues-management.constants';
import {
  assertDueCurrency,
  assertDuePaymentAmount,
  parseDuePaymentDate,
  planFifoDueSettlement,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-domain/admin-finance-staff-dues-management.domain';
import {
  StaffDuesExceedsBalanceException,
  StaffDuesInvalidAmountException,
  StaffDuesInvalidCurrencyException,
  StaffDuesInvalidDateException,
  StaffDuesInvalidIdException,
  StaffDuesMutationFailedException,
  StaffDuesStaffNotFoundException,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-exceptions/admin-finance-staff-dues-management.exceptions';
import { AdminFinanceStaffDuesManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/admin-finance-staff-dues-management-read.repository';
import { AdminFinanceStaffDuesManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/admin-finance-staff-dues-management-write.repository';

import type { PayStaffDueDto } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-dto/admin-finance-staff-dues-management-write.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBodyNull = { success: true; message: string; data: null; requestId: string };

/** Mutating staff-due settlement coordinator emitting FINANCE.STAFF_DUE.PAID outbox event (zero sibling writes). */
@Injectable()
export class AdminFinanceStaffDuesManagementOrchestratorService {
  private readonly logger = new Logger(AdminFinanceStaffDuesManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminFinanceStaffDuesManagementReadRepository,
    private readonly writeRepo: AdminFinanceStaffDuesManagementWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(STAFF_DUES_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), STAFF_DUES_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  /** Settles open staff dues FIFO atomically under FOR UPDATE locks and returns FE-parity `data: null`. */
  async payDue(
    actor: AuthenticatedActor,
    dto: PayStaffDueDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBodyNull>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    if (!STAFF_DUES_PATTERNS.UUID.test(dto.staffId)) throw new StaffDuesInvalidIdException();
    const amountMinor = assertDuePaymentAmount(dto.amount);
    const currency = assertDueCurrency(dto.currency ?? STAFF_DUES_LIMITS.DEFAULT_CURRENCY);
    const paidAt = parseDuePaymentDate(dto.date);
    const notes = dto.notes ? sanitizePlainText(dto.notes).slice(0, STAFF_DUES_LIMITS.MAX_NOTES_LENGTH) || null : null;
    const referenceCode = dto.referenceCode ? sanitizePlainText(dto.referenceCode).slice(0, STAFF_DUES_LIMITS.MAX_REF_LENGTH) || null : null;
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<ApiBodyNull>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST:/api/v1/admin/hr/dues/pay',
        idempotencyKey,
        payload: { ...dto, currency },
      },
      async () => {
        try {
          const staff = await this.readRepo.findActiveStaffOwner(gymId, dto.staffId);
          if (!staff) throw new StaffDuesStaffNotFoundException();

          await this.unitOfWork.execute(dataSource, async (session) => {
            const exists = await this.writeRepo.lockStaffRow(session.manager, gymId, staff.id);
            if (!exists) throw new StaffDuesStaffNotFoundException();
            const locked = await this.writeRepo.lockOpenDuesForStaff(session.manager, gymId, staff.id, currency);
            const plan = planFifoDueSettlement(locked, amountMinor);
            await this.writeRepo.applyDueAllocations(session.manager, gymId, plan.allocations, {
              paidAt, paymentMode: dto.paymentMode ?? null, notes, referenceCode, actorId: actor.userId,
            });
            await this.writeRepo.settlePendingPayrollsFifo(session.manager, gymId, staff.id, amountMinor, dto.paymentMode ?? null);
            const primaryDueId = plan.allocations[0]?.dueId ?? staff.id;
            const journalId = await this.writeRepo.postDuePaidLedgerJournal(session.manager, {
              gymId, branchId: staff.primary_branch_id, staffId: staff.id, dueId: primaryDueId,
              amountMinor, currency, paymentMethod: dto.paymentMode ?? null,
              narration: notes ?? 'Staff due settled',
            });
            const snapshot = {
              staffId: staff.id, branchId: staff.primary_branch_id, amountMinor, currency,
              paymentMode: dto.paymentMode ?? null, paidAt: paidAt.toISOString(),
              referenceCode, remainingDueMinor: plan.totalDueRemainingAfter, allocations: plan.allocations,
            };
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId, branchId: staff.primary_branch_id, actorId: actor.userId, actorRole: actor.role,
              aggregateId: primaryDueId, correlationId: requestId, eventName: STAFF_DUES_EVENTS.PAID,
              eventPayload: { ...snapshot, journalId, entryType: 'DUE_PAID', narration: notes },
              oldValue: { remainingDueMinor: plan.totalDueRemainingBefore },
              newValue: snapshot,
            });
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });

          return {
            statusCode: HttpStatus.OK,
            body: { success: true, message: STAFF_DUES_MESSAGES.PAID, data: null, requestId },
          };
        } catch (error) {
          if (
            error instanceof StaffDuesInvalidIdException ||
            error instanceof StaffDuesInvalidAmountException ||
            error instanceof StaffDuesExceedsBalanceException ||
            error instanceof StaffDuesInvalidCurrencyException ||
            error instanceof StaffDuesInvalidDateException ||
            error instanceof StaffDuesStaffNotFoundException
          ) { throw error; }
          this.logger.error(
            `Staff due payment failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
          );
          throw new StaffDuesMutationFailedException();
        }
      },
    );
  }
}
