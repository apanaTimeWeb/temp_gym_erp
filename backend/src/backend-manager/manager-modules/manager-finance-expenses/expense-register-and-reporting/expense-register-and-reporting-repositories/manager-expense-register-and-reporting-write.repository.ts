// RESPONSIBILITY: Atomic TENANT_DB.expenses writes with outbox + redacted audit inside UnitOfWork (Rules 8A.1, 20, 30, 39A, 118).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> expenses + events_outbox + audit_logs.
// ARCHITECTURE-EXCEPTION: Rule 75 [atomic expense insert/update/softDelete SQL repo with maker-checker guards, within 1.5x cap] [2027-06-30]

import { ConflictException, ForbiddenException, HttpStatus, Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  MANAGER_EXPENSE_BOUNDS,
  MANAGER_EXPENSE_EVENTS,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';
import {
  ManagerExpenseConstraintException,
  ManagerExpenseNotFoundException,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-exceptions/manager-expense-register-and-reporting.exceptions';

import type {
  DbExpensePaymentMode,
  DbExpenseStatus,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface AuditScope {
  gymId: string;
  branchId: string;
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}

export interface CreateExpensePersistenceInput extends AuditScope {
  title: string;
  category: string;
  amountMinor: number;
  taxAmountMinor: number;
  expenseDate: string;
  status: DbExpenseStatus;
  billNumber: string | null;
  notes: string | null;
  receiptUrl: string | null;
  vendor: string | null;
  paymentMode: DbExpensePaymentMode | null;
}

export interface UpdateExpensePatchInput {
  title?: string;
  category?: string;
  amountMinor?: number;
  taxAmountMinor?: number;
  expenseDate?: string;
  status?: DbExpenseStatus;
  billNumber?: string | null;
  notes?: string | null;
  receiptUrl?: string | null;
  vendor?: string | null;
  paymentMode?: DbExpensePaymentMode | null;
}

const PATCH_COLS: ReadonlyArray<[keyof UpdateExpensePatchInput, string]> = [
  ['title', 'title'], ['category', 'category'], ['amountMinor', 'amount_minor'],
  ['taxAmountMinor', 'tax_amount_minor'], ['expenseDate', 'expense_date'],
  ['billNumber', 'bill_number'], ['notes', 'notes'], ['receiptUrl', 'receipt_url'],
  ['vendor', 'vendor'], ['paymentMode', 'payment_mode'],
];

/** Write repository executing scoped parameterized SQL against TENANT_DB.expenses (zero duplicate entities). */
@Injectable()
export class ManagerExpenseRegisterAndReportingWriteRepository {
  /** Inserts a new expense record plus outbox + audit atomically. */
  async insertExpense(manager: EntityManager, input: CreateExpensePersistenceInput): Promise<string> {
    if (input.status === 'APPROVED') {
      throw new ForbiddenException({
        message: 'You cannot approve an expense when creating it.',
        error: 'FORBIDDEN',
        errorCode: 'EXPENSES.EXPENSE.SELF_APPROVAL_FORBIDDEN',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    const now = new Date();
    const approvedBy = null;
    const raw: unknown = await manager.query(
      `INSERT INTO "expenses" (
         "gym_id", "branch_id", "category", "title", "amount_minor", "tax_amount_minor",
         "currency", "expense_date", "status", "approved_by_user_id", "recorded_by_user_id",
         "payment_mode", "vendor", "bill_number", "receipt_url", "notes", "created_at", "updated_at"
       ) VALUES ($1::uuid,$2::uuid,$3,$4,$5::int,$6::int,$7,$8::date,$9::"expenses_status_enum",$10::uuid,$11::uuid,$12,$13,$14,$15,$16,$17,$17)
       RETURNING "id"`,
      [
        input.gymId, input.branchId, input.category, input.title, input.amountMinor, input.taxAmountMinor,
        MANAGER_EXPENSE_BOUNDS.DEFAULT_CURRENCY, input.expenseDate, input.status, approvedBy, input.actorId,
        input.paymentMode, input.vendor, input.billNumber, input.receiptUrl, input.notes, now,
      ],
    );
    const id = extractReturningRows<{ id: string }>(raw)[0]?.id ?? '';
    await this.recordEventAndAudit(manager, MANAGER_EXPENSE_EVENTS.CREATED, id, now, input, null, {
      category: input.category, amountMinor: input.amountMinor, status: input.status, expenseDate: input.expenseDate,
    });
    return id;
  }

  /** Partially updates an active expense in caller gym+branch scope with row lock and audit trail. */
  async updateExpense(
    manager: EntityManager,
    scope: AuditScope,
    id: string,
    patch: UpdateExpensePatchInput,
  ): Promise<void> {
    const now = new Date();
    const prevRaw: unknown = await manager.query(
      `SELECT "status", "amount_minor", "tax_amount_minor", "recorded_by_user_id" FROM "expenses"
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid
         AND "status" IN ('DRAFT', 'PENDING', 'APPROVED') AND "deleted_at" IS NULL
       FOR UPDATE`,
      [id, scope.gymId, scope.branchId],
    );
    const prev = extractReturningRows<{ status: DbExpenseStatus; amount_minor: number; tax_amount_minor: number; recorded_by_user_id?: string | null }>(prevRaw)[0];
    if (!prev) throw new ManagerExpenseNotFoundException();
    if (prev.status === 'APPROVED') {
      throw new ConflictException({
        message: 'Approved expenses cannot be edited.',
        error: 'CONFLICT',
        errorCode: 'EXPENSES.EXPENSE.APPROVED_IMMUTABLE',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    if (patch.status === 'APPROVED' && prev.recorded_by_user_id && prev.recorded_by_user_id === scope.actorId) {
      throw new ForbiddenException({
        message: 'You cannot approve an expense that you recorded.',
        error: 'FORBIDDEN',
        errorCode: 'EXPENSES.EXPENSE.SELF_APPROVAL_FORBIDDEN',
        statusCode: HttpStatus.FORBIDDEN,
      });
    }
    const nextAmount = patch.amountMinor ?? Number(prev.amount_minor);
    const nextTax = patch.taxAmountMinor ?? Number(prev.tax_amount_minor ?? 0);
    if (nextTax > nextAmount) {
      throw new ManagerExpenseConstraintException('Tax amount cannot exceed expense amount.');
    }

    const sets: string[] = ['"updated_at" = $4'];
    const params: unknown[] = [id, scope.gymId, scope.branchId, now];
    for (const [key, col] of PATCH_COLS) {
      if (patch[key] !== undefined) {
        params.push(patch[key]);
        sets.push(`"${col}" = $${params.length}`);
      }
    }
    if (patch.status !== undefined) {
      params.push(patch.status);
      sets.push(`"status" = $${params.length}::"expenses_status_enum"`);
      params.push(patch.status === 'APPROVED' ? scope.actorId : null);
      sets.push(`"approved_by_user_id" = $${params.length}::uuid`);
    }
    const updatedRaw: unknown = await manager.query(
      `UPDATE "expenses" SET ${sets.join(', ')}
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      params,
    );
    if (extractReturningRows<{ id: string }>(updatedRaw).length === 0) throw new ManagerExpenseNotFoundException();

    await this.recordEventAndAudit(
      manager,
      MANAGER_EXPENSE_EVENTS.UPDATED,
      id,
      now,
      scope,
      { status: prev.status, amountMinor: Number(prev.amount_minor) },
      { status: patch.status ?? prev.status, amountMinor: patch.amountMinor ?? Number(prev.amount_minor) },
    );
  }

  /** Soft-deletes an active non-approved expense in caller gym+branch scope plus outbox + audit atomically. */
  async softDeleteExpense(manager: EntityManager, scope: AuditScope, id: string): Promise<void> {
    const now = new Date();
    const lockRaw: unknown = await manager.query(
      `SELECT "status" FROM "expenses"
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [id, scope.gymId, scope.branchId],
    );
    const locked = extractReturningRows<{ status: DbExpenseStatus }>(lockRaw)[0];
    if (!locked) throw new ManagerExpenseNotFoundException();
    if (locked.status === 'APPROVED') {
      throw new ConflictException({
        message: 'Approved expenses cannot be deleted.',
        error: 'CONFLICT',
        errorCode: 'EXPENSES.EXPENSE.APPROVED_IMMUTABLE',
        statusCode: HttpStatus.CONFLICT,
      });
    }
    const raw: unknown = await manager.query(
      `UPDATE "expenses" SET "deleted_at" = $4, "updated_at" = $4
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [id, scope.gymId, scope.branchId, now],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) throw new ManagerExpenseNotFoundException();
    await this.recordEventAndAudit(manager, MANAGER_EXPENSE_EVENTS.DELETED, id, now, scope, null, { deleted: true });
  }

  private async recordEventAndAudit(
    manager: EntityManager,
    eventName: string,
    expenseId: string,
    now: Date,
    scope: AuditScope,
    oldValue: Record<string, unknown> | null,
    newValue: Record<string, unknown>,
  ): Promise<void> {
    const outboxRow: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(), eventName, eventVersion: 1, gymId: scope.gymId, branchId: scope.branchId,
      aggregateId: expenseId, correlationId: scope.correlationId, occurredAt: now,
      payload: { expenseId, ...newValue } as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxRow);

    const auditRow: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: scope.gymId, branchId: scope.branchId, actorId: scope.actorId, actorRole: UserRole.MANAGER,
      action: eventName, entityType: 'expenses', entityId: expenseId,
      oldValue: oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: scope.correlationId, ipAddress: scope.ipAddress,
    };
    await manager.getRepository(AuditLogEntity).insert(auditRow);
  }
}
