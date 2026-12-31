// RESPONSIBILITY: Transactional TENANT_DB writes for payrolls, double-entry ledger postings, events_outbox, and audit_logs (Rules 8A.1, 30, 50, 99, 119).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (atomically posts ledger_entries via BUG-0261).

import { HttpStatus, Injectable, InternalServerErrorException } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { PAYROLL_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';
import { PayrollEntity } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-repositories/payroll.entity';

import type { PayrollAuditEventInput } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository operating strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminFinancePayrollManagementWriteRepository {
  /** Locks one active payroll row FOR UPDATE strictly scoped to `(gymId, payrollId)`. */
  async lockActiveById(
    manager: EntityManager,
    gymId: string,
    payrollId: string,
  ): Promise<PayrollEntity | null> {
    return manager.getRepository(PayrollEntity).findOne({
      where: { id: payrollId, gymId },
      lock: { mode: 'pessimistic_write' },
    });
  }

  /** Inserts one payroll row inside the active transaction and returns its UUID. */
  async insertPayroll(
    manager: EntityManager,
    values: QueryDeepPartialEntity<PayrollEntity>,
  ): Promise<string> {
    const res = await manager.getRepository(PayrollEntity).insert(values);
    return String(res.identifiers[0]?.id ?? '');
  }

  /** Updates an existing payroll row strictly by `(id, gymId)`. */
  async updatePayroll(
    manager: EntityManager,
    gymId: string,
    payrollId: string,
    values: QueryDeepPartialEntity<PayrollEntity>,
  ): Promise<void> {
    await manager.getRepository(PayrollEntity).update({ id: payrollId, gymId }, values);
  }

  /** Idempotently ensures a system Chart of Accounts row exists and posts a balanced DEBIT/CREDIT journal (Rule 119, BUG-0261). */
  async postBalancedJournal(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; debitCode: string; debitName: string; debitType: 'ASSET' | 'LIABILITY' | 'EXPENSE';
      creditCode: string; creditName: string; creditType: 'ASSET' | 'LIABILITY' | 'EXPENSE';
      debitStaffId: string | null; creditStaffId: string | null; amountMinor: number; currency: string;
      entryType: string; referenceType: string; referenceId: string; paymentMethod: string | null; narration: string | null;
    },
  ): Promise<string> {
    const ensure = async (code: string, name: string, type: 'ASSET' | 'LIABILITY' | 'EXPENSE'): Promise<string> => {
      await manager.query(
        `INSERT INTO "ledger_accounts" ("gym_id","code","name","account_type","is_system")
         VALUES ($1::uuid,$2,$3,$4::"ledger_account_type_enum",true)
         ON CONFLICT ("gym_id","code") WHERE "deleted_at" IS NULL DO NOTHING`,
        [input.gymId, code, name, type],
      );
      const rows = extractReturningRows<{ id: string }>(
        await manager.query(
          `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
          [input.gymId, code],
        ),
      );
      if (!rows[0]?.id) {
        throw new InternalServerErrorException({
          message: `Required ledger account "${code}" could not be resolved.`,
          error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
          errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        });
      }
      return rows[0].id;
    };
    const [debitId, creditId] = await Promise.all([
      ensure(input.debitCode, input.debitName, input.debitType),
      ensure(input.creditCode, input.creditName, input.creditType),
    ]);
    const journalId = generateUuidV4();
    const legSql = `INSERT INTO "ledger_entries" ("gym_id","branch_id","journal_id","account_id","direction","amount_minor","currency","entry_type","reference_type","reference_id","staff_id","payment_method","narration")
      VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::"ledger_entry_direction_enum",$6::bigint,$7,$8,$9,$10::uuid,$11::uuid,$12,$13)`;
    await manager.query(legSql, [input.gymId, input.branchId, journalId, debitId, 'DEBIT', String(input.amountMinor), input.currency, input.entryType, input.referenceType, input.referenceId, input.debitStaffId, input.paymentMethod, input.narration]);
    await manager.query(legSql, [input.gymId, input.branchId, journalId, creditId, 'CREDIT', String(input.amountMinor), input.currency, input.entryType, input.referenceType, input.referenceId, input.creditStaffId, input.paymentMethod, input.narration]);
    return journalId;
  }

  /** Appends immutable outbox event + redacted audit log atomically inside caller transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: PayrollAuditEventInput,
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.aggregateId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.eventPayload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);

    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId,
      branchId: input.branchId,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: PAYROLL_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
