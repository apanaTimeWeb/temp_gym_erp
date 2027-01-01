// RESPONSIBILITY: Transactional TENANT_DB FIFO row locking/updates for staff_dues, payroll sync, double-entry ledger, events_outbox, and audit_logs (Rules 8A.1, 30, 50, 99, 119).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (canonical staff -> staff_dues -> payrolls lock order — BUG-0261/BUG-0262).

import { HttpStatus, Injectable, InternalServerErrorException } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { STAFF_DUES_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-constants/admin-finance-staff-dues-management.constants';
import {
  StaffDueEntity,
  type StaffDuePaymentMode,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-repositories/staff-due.entity';

import type {
  DueAllocationItem,
  DueAuditEventInput,
  LockedOpenDueRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-types/admin-finance-staff-dues-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository executing strictly inside caller-owned UnitOfWork transaction. */
@Injectable()
export class AdminFinanceStaffDuesManagementWriteRepository {
  /** Canonical lock root: locks staff row FOR UPDATE first to serialize Admin & Manager due payments (BUG-0262). */
  async lockStaffRow(manager: EntityManager, gymId: string, staffId: string): Promise<boolean> {
    const raw: unknown = await manager.query(
      `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL FOR UPDATE`,
      [gymId, staffId],
    );
    return extractReturningRows<{ id: string }>(raw).length === 1;
  }

  /** Settles matching pending payroll rows FIFO inside same TX so Admin & Manager stay synchronized (BUG-0262). */
  async settlePendingPayrollsFifo(
    manager: EntityManager,
    gymId: string,
    staffId: string,
    amountMinor: number,
    paymentMode: StaffDuePaymentMode | null,
  ): Promise<void> {
    const raw: unknown = await manager.query(
      `SELECT "id", "total_minor", "paid_minor", "pending_minor", "payment_mode"
       FROM "payrolls"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "pending_minor" > 0 AND "deleted_at" IS NULL
       ORDER BY "period_month" ASC, "id" ASC FOR UPDATE`,
      [gymId, staffId],
    );
    let remaining = amountMinor;
    for (const p of extractReturningRows<{ id: string; total_minor: number; paid_minor: number; pending_minor: number; payment_mode: string | null }>(raw)) {
      if (remaining <= 0) break;
      const take = Math.min(Number(p.pending_minor ?? 0), remaining);
      remaining -= take;
      const nextPaid = Number(p.paid_minor ?? 0) + take;
      const nextPending = Number(p.total_minor ?? 0) - nextPaid;
      await manager.query(
        `UPDATE "payrolls" SET "paid_minor" = $3::int, "pending_minor" = $4::int,
           "status" = $5::payrolls_status_enum, "paid_at" = now(),
           "payment_mode" = COALESCE($6, "payment_mode"), "updated_at" = now()
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
        [p.id, gymId, nextPaid, nextPending, nextPending === 0 ? 'PAID' : 'PARTIAL', paymentMode],
      );
    }
  }

  /** Posts balanced DUE_PAID double-entry journal inside caller transaction (Rule 119, BUG-0261). */
  async postDuePaidLedgerJournal(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; staffId: string; dueId: string;
      amountMinor: number; currency: string; paymentMethod: string | null; narration: string | null;
    },
  ): Promise<string> {
    const ensure = async (code: string, name: string, type: 'ASSET' | 'LIABILITY'): Promise<string> => {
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
    const [payAccId, cashAccId] = await Promise.all([
      ensure('STAFF_PAYABLE', 'Staff Salaries Payable', 'LIABILITY'),
      ensure('CASH_BANK', 'Cash and Bank Clearing', 'ASSET'),
    ]);
    const journalId = generateUuidV4();
    const legSql = `INSERT INTO "ledger_entries" ("gym_id","branch_id","journal_id","account_id","direction","amount_minor","currency","entry_type","reference_type","reference_id","staff_id","payment_method","narration")
      VALUES ($1::uuid,$2::uuid,$3::uuid,$4::uuid,$5::"ledger_entry_direction_enum",$6::bigint,$7,'DUE_PAID','STAFF_DUE',$8::uuid,$9::uuid,$10,$11)`;
    await manager.query(legSql, [input.gymId, input.branchId, journalId, payAccId, 'DEBIT', String(input.amountMinor), input.currency, input.dueId, input.staffId, input.paymentMethod, input.narration]);
    await manager.query(legSql, [input.gymId, input.branchId, journalId, cashAccId, 'CREDIT', String(input.amountMinor), input.currency, input.dueId, null, input.paymentMethod, input.narration]);
    return journalId;
  }

  /** Locks open/partial staff dues FOR UPDATE in deterministic FIFO order (`created_at ASC, id ASC`). */
  async lockOpenDuesForStaff(
    manager: EntityManager,
    gymId: string,
    staffId: string,
    currency: string,
  ): Promise<LockedOpenDueRow[]> {
    const raw: unknown = await manager.query(
      `SELECT "id", "branch_id" AS "branchId", "due_minor" AS "dueMinor", "settled_minor" AS "settledMinor"
       FROM "staff_dues"
       WHERE "gym_id" = $1::uuid AND "staff_id" = $2::uuid AND "currency" = $3
         AND "status" <> 'SETTLED' AND "deleted_at" IS NULL
       ORDER BY "created_at" ASC, "id" ASC
       FOR UPDATE`,
      [gymId, staffId, currency],
    );
    return extractReturningRows<LockedOpenDueRow>(raw).map((r) => ({
      id: r.id,
      branchId: r.branchId,
      dueMinor: Number(r.dueMinor ?? 0),
      settledMinor: Number(r.settledMinor ?? 0),
    }));
  }

  /** Applies computed FIFO allocation updates strictly scoped by `(id, gymId)`. */
  async applyDueAllocations(
    manager: EntityManager,
    gymId: string,
    allocations: readonly DueAllocationItem[],
    meta: {
      paidAt: Date;
      paymentMode: StaffDuePaymentMode | null;
      notes: string | null;
      referenceCode: string | null;
      actorId: string;
    },
  ): Promise<void> {
    const repo = manager.getRepository(StaffDueEntity);
    for (const item of allocations) {
      await repo.update(
        { id: item.dueId, gymId },
        {
          settledMinor: item.newSettledMinor,
          status: item.newStatus,
          lastPaidAt: meta.paidAt,
          recordedByUserId: meta.actorId,
          ...(meta.paymentMode !== null ? { paymentMode: meta.paymentMode } : {}),
          ...(meta.notes !== null ? { notes: meta.notes } : {}),
          ...(meta.referenceCode !== null ? { referenceCode: meta.referenceCode } : {}),
        },
      );
    }
  }

  /** Appends immutable outbox event + redacted audit log atomically inside caller transaction. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: DueAuditEventInput,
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
      entityType: STAFF_DUES_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>>,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
