// RESPONSIBILITY: Atomic orchestrator for POST /api/v1/admin/hr/advances with Rule 103 idempotency, staff ownership guard, outbox event, and afterCommit cache bump (Rules 0A.2, 50, 103, 106, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(salary_advances + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  SALARY_ADVANCE_CACHE_CONFIG,
  SALARY_ADVANCE_EVENTS,
  SALARY_ADVANCE_LIMITS,
  SALARY_ADVANCE_MESSAGES,
  SALARY_ADVANCE_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-constants/admin-finance-salary-advance-management.constants';
import {
  assertAdvanceAmountMinor,
  assertAdvanceCurrency,
  parseAdvanceDisbursedAt,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-domain/admin-finance-salary-advance-management.domain';
import {
  SalaryAdvanceInvalidAmountException,
  SalaryAdvanceInvalidCurrencyException,
  SalaryAdvanceInvalidDateException,
  SalaryAdvanceInvalidIdException,
  SalaryAdvanceMutationFailedException,
  SalaryAdvanceStaffNotFoundException,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-exceptions/admin-finance-salary-advance-management.exceptions';
import { AdminFinanceSalaryAdvanceManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/admin-finance-salary-advance-management-read.repository';
import { AdminFinanceSalaryAdvanceManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/admin-finance-salary-advance-management-write.repository';
import { SalaryAdvanceStatus } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-repositories/salary-advance.entity';

import type { CreateSalaryAdvanceDto } from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-dto/admin-finance-salary-advance-management-write.dto';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBodyNull = { success: true; message: string; data: null; requestId: string };

/** Mutating advance coordinator emitting FINANCE.ADVANCE.CREATED outbox event (zero direct sibling writes). */
@Injectable()
export class AdminFinanceSalaryAdvanceManagementOrchestratorService {
  private readonly logger = new Logger(AdminFinanceSalaryAdvanceManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminFinanceSalaryAdvanceManagementReadRepository,
    private readonly writeRepo: AdminFinanceSalaryAdvanceManagementWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(SALARY_ADVANCE_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), SALARY_ADVANCE_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  /** Records a disbursed staff salary advance atomically and returns FE-parity `data: null`. */
  async recordAdvance(
    actor: AuthenticatedActor,
    dto: CreateSalaryAdvanceDto,
    idempotencyKey: string | undefined,
  ): Promise<IdempotencyResult<ApiBodyNull>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    if (!SALARY_ADVANCE_PATTERNS.UUID.test(dto.staffId)) throw new SalaryAdvanceInvalidIdException();
    const amountMinor = assertAdvanceAmountMinor(dto.amount);
    const currency = assertAdvanceCurrency(dto.currency ?? SALARY_ADVANCE_LIMITS.DEFAULT_CURRENCY);
    const disbursedAt = parseAdvanceDisbursedAt(dto.date);
    const notes = dto.notes ? sanitizePlainText(dto.notes).slice(0, SALARY_ADVANCE_LIMITS.MAX_NOTES_LENGTH) : null;
    const reason = dto.reason ? sanitizePlainText(dto.reason).slice(0, SALARY_ADVANCE_LIMITS.MAX_REASON_LENGTH) : (notes ? notes.slice(0, SALARY_ADVANCE_LIMITS.MAX_REASON_LENGTH) : null);
    const referenceCode = dto.referenceCode ? sanitizePlainText(dto.referenceCode).slice(0, SALARY_ADVANCE_LIMITS.MAX_REF_LENGTH) : null;
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<ApiBodyNull>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: 'POST:/api/v1/admin/hr/advances',
        idempotencyKey,
        payload: { ...dto, currency },
      },
      async () => {
        try {
          const staff = await this.readRepo.findActiveStaffOwner(gymId, dto.staffId);
          if (!staff) throw new SalaryAdvanceStaffNotFoundException();

          await this.unitOfWork.execute(dataSource, async (session) => {
            const id = await this.writeRepo.insertAdvance(session.manager, {
              gymId, branchId: staff.primary_branch_id, staffId: staff.id,
              amountMinor, currency, reason, notes, paymentMode: dto.paymentMode ?? null,
              disbursedAt, referenceCode, recordedByUserId: actor.userId, status: SalaryAdvanceStatus.DISBURSED,
            });
            const snapshot = {
              id, staffId: staff.id, branchId: staff.primary_branch_id,
              amountMinor, currency, paymentMode: dto.paymentMode ?? null,
              status: SalaryAdvanceStatus.DISBURSED, disbursedAt: disbursedAt.toISOString(),
              referenceCode,
            };
            const journalId = await this.writeRepo.postAdvanceLedgerJournal(session.manager, {
              gymId, branchId: staff.primary_branch_id, staffId: staff.id, advanceId: id,
              amountMinor, currency, paymentMethod: dto.paymentMode ?? null,
              narration: notes ?? reason ?? 'Salary advance disbursed',
            });
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId, branchId: staff.primary_branch_id, actorId: actor.userId, actorRole: actor.role,
              aggregateId: id, correlationId: requestId, eventName: SALARY_ADVANCE_EVENTS.CREATED,
              eventPayload: { ...snapshot, journalId, entryType: 'ADVANCE_GIVEN', narration: notes ?? reason },
              newValue: snapshot,
            });
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });

          return {
            statusCode: HttpStatus.CREATED,
            body: { success: true, message: SALARY_ADVANCE_MESSAGES.RECORDED, data: null, requestId },
          };
        } catch (error) {
          if (
            error instanceof SalaryAdvanceInvalidIdException ||
            error instanceof SalaryAdvanceInvalidAmountException ||
            error instanceof SalaryAdvanceInvalidCurrencyException ||
            error instanceof SalaryAdvanceInvalidDateException ||
            error instanceof SalaryAdvanceStaffNotFoundException
          ) { throw error; }
          this.logger.error(
            `Salary advance failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`,
          );
          throw new SalaryAdvanceMutationFailedException();
        }
      },
    );
  }
}
