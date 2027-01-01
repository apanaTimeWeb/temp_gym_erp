// RESPONSIBILITY: Orchestrates idempotent create/update/delete expense workflows with PG error mapping (Rules 8A.1, 8B, 46, 103, 109).
// FLOW: CommandController -> Orchestrator -> IdempotencyService -> UnitOfWork(TENANT_DB) -> WriteRepo -> QueryService.

import { HttpStatus, Injectable } from '@nestjs/common';

import { formatDateInTimezone } from '@/core/utils/date-timezone.utils';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { sanitizePlainText } from '@/core/utils/sanitization.utils';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';
import { UnitOfWorkService } from '@/infrastructure/database/unit-of-work.service';
import { IdempotencyService } from '@/infrastructure/redis/idempotency.service';

import {
  MANAGER_EXPENSE_ENDPOINTS,
  MANAGER_EXPENSE_MESSAGES,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';
import {
  isSafeHttpReceiptUrl,
  isValidExpenseCivilDate,
  mapWirePaymentModeToDb,
  mapWireStatusToDb,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-domain/manager-expense-register-and-reporting.domain';
import {
  ManagerExpenseConstraintException,
  ManagerExpenseDuplicateReferenceException,
  ManagerExpenseEmptyUpdateException,
  ManagerExpenseInvalidDateRangeException,
  ManagerExpenseInvalidPaymentModeException,
  ManagerExpenseInvalidReceiptUrlException,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-exceptions/manager-expense-register-and-reporting.exceptions';
import { ManagerExpenseRegisterAndReportingReadRepository } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-repositories/manager-expense-register-and-reporting-read.repository';
import {
  ManagerExpenseRegisterAndReportingWriteRepository,
  type UpdateExpensePatchInput,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-repositories/manager-expense-register-and-reporting-write.repository';
import { ManagerExpenseRegisterAndReportingQueryService } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-services/manager-expense-register-and-reporting-query.service';

import type {
  CreateManagerExpenseDto,
  UpdateManagerExpenseDto,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-dto/manager-expense-register-and-reporting-write.dto';
import type {
  DbExpensePaymentMode,
  ExpenseCommandResult,
  ManagerExpenseWireData,
  StoredExpenseIdempotencyMeta,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

function readPgErrorCode(error: unknown): string | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const candidate = error as { code?: unknown; driverError?: { code?: unknown } };
  if (typeof candidate.code === 'string') return candidate.code;
  if (typeof candidate.driverError?.code === 'string') return candidate.driverError.code;
  return undefined;
}

/** Orchestrator coordinating idempotent TENANT_DB expense mutations and safe PG constraint translation. */
@Injectable()
export class ManagerExpenseRegisterAndReportingOrchestratorService {
  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly unitOfWork: UnitOfWorkService,
    private readonly idempotency: IdempotencyService,
    private readonly readRepo: ManagerExpenseRegisterAndReportingReadRepository,
    private readonly writeRepo: ManagerExpenseRegisterAndReportingWriteRepository,
    private readonly queryService: ManagerExpenseRegisterAndReportingQueryService,
  ) {}

  /** Creates an expense atomically (`PAID` -> `APPROVED`, `PENDING` -> `PENDING`). */
  async createExpense(
    actor: AuthenticatedActor,
    dto: CreateManagerExpenseDto,
    idempotencyKey: string | undefined,
  ): Promise<ExpenseCommandResult<ManagerExpenseWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const paymentMode = this.resolvePaymentMode(dto.paymentMode);
    this.assertReceiptUrl(dto.receiptUrl);
    await this.assertValidExpenseDate(gymId, dto.date);
    if ((dto.taxAmount ?? 0) > dto.amount) {
      throw new ManagerExpenseConstraintException('Tax amount cannot exceed expense amount.');
    }

    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const outcome = await this.idempotency.executeOnce<StoredExpenseIdempotencyMeta>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: MANAGER_EXPENSE_ENDPOINTS.CREATE,
        idempotencyKey,
        payload: dto,
      },
      async () => {
        const expenseId = await this.runWithPgMapping(() =>
          this.unitOfWork.execute(dataSource, (session) =>
            this.writeRepo.insertExpense(session.manager, {
              gymId, branchId, actorId: actor.userId, correlationId: requestId, ipAddress,
              title: sanitizePlainText(dto.title),
              category: sanitizePlainText(dto.category),
              amountMinor: dto.amount,
              taxAmountMinor: dto.taxAmount ?? 0,
              expenseDate: dto.date,
              status: mapWireStatusToDb(dto.status),
              billNumber: dto.referenceNo ? sanitizePlainText(dto.referenceNo) : null,
              notes: dto.notes ? sanitizePlainText(dto.notes) : null,
              receiptUrl: dto.receiptUrl ?? null,
              vendor: dto.vendorName ? sanitizePlainText(dto.vendorName) : null,
              paymentMode,
            }),
          ),
        );
        return { statusCode: HttpStatus.CREATED, body: { expenseId } };
      },
    );

    const data = await this.queryService.getExpenseById(outcome.body.expenseId);
    return {
      replayed: outcome.replayed,
      statusCode: outcome.statusCode,
      body: { success: true, message: MANAGER_EXPENSE_MESSAGES.CREATED, data, requestId },
    };
  }

  /** Partially updates an expense in caller gym+branch scope idempotently. */
  async updateExpense(
    actor: AuthenticatedActor,
    id: string,
    dto: UpdateManagerExpenseDto,
    idempotencyKey: string | undefined,
  ): Promise<ExpenseCommandResult<ManagerExpenseWireData>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const patch = this.buildPatchInput(dto);
    if (Object.keys(patch).length === 0) throw new ManagerExpenseEmptyUpdateException();
    if (dto.date !== undefined) {
      await this.assertValidExpenseDate(gymId, dto.date);
    }
    if (dto.amount !== undefined && dto.taxAmount !== undefined && dto.taxAmount > dto.amount) {
      throw new ManagerExpenseConstraintException('Tax amount cannot exceed expense amount.');
    }

    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const outcome = await this.idempotency.executeOnce<StoredExpenseIdempotencyMeta>(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: MANAGER_EXPENSE_ENDPOINTS.UPDATE,
        idempotencyKey,
        payload: { id, ...dto },
      },
      async () => {
        await this.runWithPgMapping(() =>
          this.unitOfWork.execute(dataSource, (session) =>
            this.writeRepo.updateExpense(session.manager, { gymId, branchId, actorId: actor.userId, correlationId: requestId, ipAddress }, id, patch),
          ),
        );
        return { statusCode: HttpStatus.OK, body: { expenseId: id } };
      },
    );

    const data = await this.queryService.getExpenseById(outcome.body.expenseId);
    return {
      replayed: outcome.replayed,
      statusCode: HttpStatus.OK,
      body: { success: true, message: MANAGER_EXPENSE_MESSAGES.UPDATED, data, requestId },
    };
  }

  /** Soft-deletes an expense in caller gym+branch scope idempotently. */
  async deleteExpense(
    actor: AuthenticatedActor,
    id: string,
    idempotencyKey: string | undefined,
  ): Promise<ExpenseCommandResult<{ id: string }>> {
    const gymId = this.tenantContext.getGymId();
    const branchId = this.tenantContext.getBranchId();
    const requestId = this.tenantContext.getRequestId();
    const ipAddress = getCurrentRequestContext()?.client.ipAddress ?? null;
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();

    return this.idempotency.executeOnce(
      {
        dataSource,
        actorId: actor.userId,
        tenantScope: gymId,
        endpoint: MANAGER_EXPENSE_ENDPOINTS.DELETE,
        idempotencyKey,
        payload: { id },
      },
      async () => {
        await this.unitOfWork.execute(dataSource, (session) =>
          this.writeRepo.softDeleteExpense(session.manager, { gymId, branchId, actorId: actor.userId, correlationId: requestId, ipAddress }, id),
        );
        return {
          statusCode: HttpStatus.OK,
          body: { success: true as const, message: MANAGER_EXPENSE_MESSAGES.DELETED, data: { id }, requestId },
        };
      },
    );
  }

  private buildPatchInput(dto: UpdateManagerExpenseDto): UpdateExpensePatchInput {
    const patch: UpdateExpensePatchInput = {};
    if (dto.title !== undefined) patch.title = sanitizePlainText(dto.title);
    if (dto.category !== undefined) patch.category = sanitizePlainText(dto.category);
    if (dto.amount !== undefined) patch.amountMinor = dto.amount;
    if (dto.taxAmount !== undefined) patch.taxAmountMinor = dto.taxAmount;
    if (dto.date !== undefined) patch.expenseDate = dto.date;
    if (dto.status !== undefined) patch.status = mapWireStatusToDb(dto.status);
    if (dto.referenceNo !== undefined) patch.billNumber = dto.referenceNo ? sanitizePlainText(dto.referenceNo) : null;
    if (dto.notes !== undefined) patch.notes = dto.notes ? sanitizePlainText(dto.notes) : null;
    if (dto.receiptUrl !== undefined) {
      this.assertReceiptUrl(dto.receiptUrl);
      patch.receiptUrl = dto.receiptUrl;
    }
    if (dto.vendorName !== undefined) patch.vendor = dto.vendorName ? sanitizePlainText(dto.vendorName) : null;
    if (dto.paymentMode !== undefined) patch.paymentMode = this.resolvePaymentMode(dto.paymentMode);
    return patch;
  }

  private resolvePaymentMode(mode: CreateManagerExpenseDto['paymentMode']): DbExpensePaymentMode | null {
    if (mode === undefined || mode === null) return null;
    const mapped = mapWirePaymentModeToDb(mode);
    if (!mapped) throw new ManagerExpenseInvalidPaymentModeException();
    return mapped;
  }

  private assertReceiptUrl(receiptUrl: string | null | undefined): void {
    if (receiptUrl && !isSafeHttpReceiptUrl(receiptUrl)) throw new ManagerExpenseInvalidReceiptUrlException();
  }

  private async assertValidExpenseDate(gymId: string, dateValue: string): Promise<void> {
    if (!isValidExpenseCivilDate(dateValue)) {
      throw new ManagerExpenseInvalidDateRangeException('Expense date must be a valid calendar date (YYYY-MM-DD).');
    }
    const tz = await this.readRepo.findBusinessTimezone(gymId);
    const today = formatDateInTimezone(new Date(), tz);
    if (dateValue > today) {
      throw new ManagerExpenseInvalidDateRangeException('Expense date cannot be in the future.');
    }
  }

  private async runWithPgMapping<T>(work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      const code = readPgErrorCode(error);
      if (code === '23505') throw new ManagerExpenseDuplicateReferenceException();
      if (code === '23514' || code === '22007' || code === '22008') throw new ManagerExpenseConstraintException();
      throw error;
    }
  }
}
