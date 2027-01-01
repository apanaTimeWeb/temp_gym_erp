// RESPONSIBILITY: Atomic orchestrator for payroll create/update with Rule 103 idempotency, FOR UPDATE locking, outbox events, and afterCommit cache bump (Rules 0A.2, 50, 103, 106, 109, 119).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(payrolls + outbox + audit) -> onAfterCommit cache bump.

import { HttpStatus, Injectable, Logger } from '@nestjs/common';

import { sanitizePlainText } from '@/core/utils/sanitization.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService, type IdempotencyResult } from '@/infrastructure/redis/idempotency.service';
import { RedisCacheService } from '@/infrastructure/redis/redis-cache.service';

import {
  PAYROLL_CACHE_CONFIG,
  PAYROLL_EVENTS,
  PAYROLL_LIMITS,
  PAYROLL_MESSAGES,
  PAYROLL_PATTERNS,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';
import {
  assertPayrollCurrency,
  computePayrollAmounts,
  isPgUniqueViolation,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-domain/admin-finance-payroll-management.domain';
import {
  PayrollDuplicateRunException,
  PayrollEmptyUpdateException,
  PayrollInvalidAmountException,
  PayrollInvalidCurrencyException,
  PayrollInvalidIdException,
  PayrollInvalidMonthException,
  PayrollMutationFailedException,
  PayrollRecordNotFoundException,
  PayrollReversalRequiredException,
  PayrollStaffMismatchException,
  PayrollStaffNotFoundException,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-exceptions/admin-finance-payroll-management.exceptions';
import { mapPayrollRowToWire } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-mappers/admin-finance-payroll-management.mapper';
import { AdminFinancePayrollManagementReadRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/admin-finance-payroll-management-read.repository';
import { AdminFinancePayrollManagementWriteRepository } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/admin-finance-payroll-management-write.repository';

import type {
  CreatePayrollDto,
  UpdatePayrollDto,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-dto/admin-finance-payroll-management-write.dto';
import type { PayrollWire } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

type ApiBody<T> = { success: true; message: string; data: T; requestId: string };

/** Mutating payroll coordinator emitting transactional outbox events for downstream ledger posting (zero direct sibling writes). */
@Injectable()
export class AdminFinancePayrollManagementOrchestratorService {
  private readonly logger = new Logger(AdminFinancePayrollManagementOrchestratorService.name);

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: AdminFinancePayrollManagementReadRepository,
    private readonly writeRepo: AdminFinancePayrollManagementWriteRepository,
    private readonly redisCache: RedisCacheService,
  ) {}

  private async bumpCacheVersion(gymId: string): Promise<void> {
    const verKey = this.redisCache.buildKey(PAYROLL_CACHE_CONFIG.NAMESPACE, gymId, 'ver');
    await this.redisCache.set(verKey, generateUuidV4(), PAYROLL_CACHE_CONFIG.TTL_SECONDS * 24);
  }

  private handleError(error: unknown, op: string, gymId: string, requestId: string): never {
    if (
      error instanceof PayrollInvalidIdException || error instanceof PayrollInvalidMonthException ||
      error instanceof PayrollInvalidCurrencyException || error instanceof PayrollInvalidAmountException ||
      error instanceof PayrollEmptyUpdateException ||
      error instanceof PayrollStaffMismatchException || error instanceof PayrollReversalRequiredException ||
      error instanceof PayrollStaffNotFoundException || error instanceof PayrollRecordNotFoundException ||
      error instanceof PayrollDuplicateRunException
    ) { throw error; }
    if (isPgUniqueViolation(error)) throw new PayrollDuplicateRunException();
    this.logger.error(`Payroll ${op} failed requestId=${requestId} gymId=${gymId} err=${error instanceof Error ? error.name : 'unknown'}`);
    throw new PayrollMutationFailedException();
  }

  /** Creates a monthly payroll run atomically with outbox event(s) and audit record. */
  async createPayroll(actor: AuthenticatedActor, dto: CreatePayrollDto, idempotencyKey: string | undefined): Promise<IdempotencyResult<ApiBody<PayrollWire>>> {
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    if (!PAYROLL_PATTERNS.UUID.test(dto.staffId)) throw new PayrollInvalidIdException();
    if (!PAYROLL_PATTERNS.PERIOD_MONTH.test(dto.month)) throw new PayrollInvalidMonthException();
    const currency = assertPayrollCurrency(dto.currency ?? PAYROLL_LIMITS.DEFAULT_CURRENCY);
    const amounts = computePayrollAmounts(dto.amount, dto.paidAmount ?? 0, 0);
    const notes = dto.notes ? sanitizePlainText(dto.notes).slice(0, PAYROLL_LIMITS.MAX_NOTES_LENGTH) : null;
    const referenceCode = dto.referenceCode ? sanitizePlainText(dto.referenceCode).slice(0, 80) : null;
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<ApiBody<PayrollWire>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: 'POST:/api/v1/admin/hr/payrolls', idempotencyKey, payload: { ...dto, currency } },
      async () => {
        try {
          const staff = await this.readRepo.findActiveStaffOwner(gymId, dto.staffId);
          if (!staff) throw new PayrollStaffNotFoundException();
          const paidAt = amounts.paidMinor > 0 ? new Date() : null;

          const createdId = await this.unitOfWork.execute(dataSource, async (session) => {
            const id = await this.writeRepo.insertPayroll(session.manager, {
              gymId, branchId: staff.primary_branch_id, staffId: staff.id, periodMonth: dto.month,
              totalMinor: amounts.totalMinor, paidMinor: amounts.paidMinor, pendingMinor: amounts.pendingMinor,
              currency, status: amounts.status, paidAt, paymentMode: dto.paymentMode ?? null, notes, referenceCode,
            });
            const snapshot = { id, staffId: staff.id, branchId: staff.primary_branch_id, month: dto.month, ...amounts, currency, paymentMode: dto.paymentMode ?? null };
            let genJournalId = generateUuidV4();
            if (amounts.totalMinor > 0) {
              genJournalId = await this.writeRepo.postBalancedJournal(session.manager, {
                gymId, branchId: staff.primary_branch_id,
                debitCode: 'SALARY_EXPENSE', debitName: 'Staff Salary Expense', debitType: 'EXPENSE',
                creditCode: 'STAFF_PAYABLE', creditName: 'Staff Salaries Payable', creditType: 'LIABILITY',
                debitStaffId: null, creditStaffId: staff.id, amountMinor: amounts.totalMinor, currency,
                entryType: 'SALARY_GENERATED', referenceType: 'PAYROLL', referenceId: id,
                paymentMethod: null, narration: `Payroll created for ${dto.month}`,
              });
            }
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId, branchId: staff.primary_branch_id, actorId: actor.userId, actorRole: actor.role,
              aggregateId: id, correlationId: requestId, eventName: PAYROLL_EVENTS.CREATED,
              eventPayload: { ...snapshot, journalId: genJournalId, entryType: 'SALARY_GENERATED' }, oldValue: null, newValue: snapshot,
            });
            if (amounts.paidDeltaMinor > 0) {
              const paidJournalId = await this.writeRepo.postBalancedJournal(session.manager, {
                gymId, branchId: staff.primary_branch_id,
                debitCode: 'STAFF_PAYABLE', debitName: 'Staff Salaries Payable', debitType: 'LIABILITY',
                creditCode: 'CASH_BANK', creditName: 'Cash and Bank Clearing', creditType: 'ASSET',
                debitStaffId: staff.id, creditStaffId: null, amountMinor: amounts.paidDeltaMinor, currency,
                entryType: 'SALARY_PAID', referenceType: 'PAYROLL', referenceId: id,
                paymentMethod: dto.paymentMode ?? null, narration: `Initial salary payment for ${dto.month}`,
              });
              await this.writeRepo.recordEventAndAudit(session.manager, {
                gymId, branchId: staff.primary_branch_id, actorId: actor.userId, actorRole: actor.role,
                aggregateId: id, correlationId: requestId, eventName: PAYROLL_EVENTS.PAID,
                eventPayload: { ...snapshot, journalId: paidJournalId, entryType: 'SALARY_PAID', paidDeltaMinor: amounts.paidDeltaMinor }, oldValue: null, newValue: snapshot,
              });
            }
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
            return id;
          });

          const row = await this.readRepo.findById(gymId, createdId);
          if (!row) throw new PayrollMutationFailedException();
          return { statusCode: HttpStatus.CREATED, body: { success: true, message: PAYROLL_MESSAGES.CREATED, data: mapPayrollRowToWire(row), requestId } };
        } catch (error) {
          this.handleError(error, 'create', gymId, requestId);
        }
      },
    );
  }

  /** Updates a payroll run under FOR UPDATE lock enforcing monotonic paid progression and outbox events. */
  async updatePayroll(actor: AuthenticatedActor, id: string, dto: UpdatePayrollDto, idempotencyKey: string | undefined): Promise<IdempotencyResult<ApiBody<PayrollWire>>> {
    if (!PAYROLL_PATTERNS.UUID.test(id)) throw new PayrollInvalidIdException();
    const gymId = this.tenantContext.getGymId();
    const requestId = this.tenantContext.getRequestId();
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce<ApiBody<PayrollWire>>(
      { dataSource, actorId: actor.userId, tenantScope: gymId, endpoint: `PATCH:/api/v1/admin/hr/payrolls/${id}`, idempotencyKey, payload: { id, ...dto } },
      async () => {
        try {
          const hasField =
            dto.staffId !== undefined ||
            dto.amount !== undefined ||
            dto.paidAmount !== undefined ||
            dto.paymentMode !== undefined ||
            dto.notes !== undefined ||
            dto.referenceCode !== undefined;
          if (!hasField) throw new PayrollEmptyUpdateException();
          await this.unitOfWork.execute(dataSource, async (session) => {
            const existing = await this.writeRepo.lockActiveById(session.manager, gymId, id);
            if (!existing) throw new PayrollRecordNotFoundException();
            if (dto.staffId && dto.staffId !== existing.staffId) throw new PayrollStaffMismatchException();

            const amounts = computePayrollAmounts(dto.amount ?? existing.totalMinor, dto.paidAmount ?? existing.paidMinor, existing.paidMinor);
            const paidAt = amounts.paidMinor > 0 ? (existing.paidAt ?? new Date()) : null;
            const notes = dto.notes !== undefined ? sanitizePlainText(dto.notes).slice(0, PAYROLL_LIMITS.MAX_NOTES_LENGTH) : existing.notes;
            const referenceCode = dto.referenceCode !== undefined ? sanitizePlainText(dto.referenceCode).slice(0, 80) : existing.referenceCode;
            const paymentMode = dto.paymentMode ?? existing.paymentMode;

            await this.writeRepo.updatePayroll(session.manager, gymId, id, {
              totalMinor: amounts.totalMinor, paidMinor: amounts.paidMinor, pendingMinor: amounts.pendingMinor,
              status: amounts.status, paidAt, paymentMode, notes, referenceCode,
            });
            const oldValue = { totalMinor: existing.totalMinor, paidMinor: existing.paidMinor, pendingMinor: existing.pendingMinor, status: existing.status };
            const newValue = { totalMinor: amounts.totalMinor, paidMinor: amounts.paidMinor, pendingMinor: amounts.pendingMinor, status: amounts.status, paymentMode };
            await this.writeRepo.recordEventAndAudit(session.manager, {
              gymId, branchId: existing.branchId, actorId: actor.userId, actorRole: actor.role,
              aggregateId: id, correlationId: requestId, eventName: PAYROLL_EVENTS.UPDATED,
              eventPayload: { id, staffId: existing.staffId, branchId: existing.branchId, month: existing.periodMonth, currency: existing.currency, ...newValue },
              oldValue, newValue,
            });
            if (amounts.paidDeltaMinor > 0) {
              const paidJournalId = await this.writeRepo.postBalancedJournal(session.manager, {
                gymId, branchId: existing.branchId,
                debitCode: 'STAFF_PAYABLE', debitName: 'Staff Salaries Payable', debitType: 'LIABILITY',
                creditCode: 'CASH_BANK', creditName: 'Cash and Bank Clearing', creditType: 'ASSET',
                debitStaffId: existing.staffId, creditStaffId: null, amountMinor: amounts.paidDeltaMinor, currency: existing.currency,
                entryType: 'SALARY_PAID', referenceType: 'PAYROLL', referenceId: id,
                paymentMethod: paymentMode ?? null, narration: `Payroll payment update (${existing.periodMonth})`,
              });
              await this.writeRepo.recordEventAndAudit(session.manager, {
                gymId, branchId: existing.branchId, actorId: actor.userId, actorRole: actor.role,
                aggregateId: id, correlationId: requestId, eventName: PAYROLL_EVENTS.PAID,
                eventPayload: { id, staffId: existing.staffId, branchId: existing.branchId, month: existing.periodMonth, currency: existing.currency, journalId: paidJournalId, entryType: 'SALARY_PAID', paidDeltaMinor: amounts.paidDeltaMinor, paymentMode },
                oldValue, newValue,
              });
            }
            session.onAfterCommit(() => this.bumpCacheVersion(gymId));
          });

          const row = await this.readRepo.findById(gymId, id);
          if (!row) throw new PayrollRecordNotFoundException();
          return { statusCode: HttpStatus.OK, body: { success: true, message: PAYROLL_MESSAGES.UPDATED, data: mapPayrollRowToWire(row), requestId } };
        } catch (error) {
          this.handleError(error, 'update', gymId, requestId);
        }
      },
    );
  }
}
