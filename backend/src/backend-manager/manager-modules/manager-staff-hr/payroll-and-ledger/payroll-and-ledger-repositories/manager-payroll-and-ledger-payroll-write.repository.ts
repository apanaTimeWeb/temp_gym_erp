// RESPONSIBILITY: Transactional SQL writes for TENANT_DB.payrolls, events_outbox, and audit_logs (Rules 7, 8A.1, 30, 50).
// FLOW: Orchestrator -> UnitOfWork -> PayrollWriteRepository -> TENANT_DB (zero sibling entity imports).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { PayrollPaymentModeCode, PayrollStatusCode } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';
import type {
  PayrollAuditEventInput,
  PayrollRawRow,
  StaffBasicRow,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Concern-split repository performing branch-scoped payroll mutations, outbox events, and audit logs. */
@Injectable()
export class ManagerPayrollAndLedgerPayrollWriteRepository {
  /** Locks one active staff row FOR UPDATE inside caller branch. */
  async lockActiveStaff(manager: EntityManager, gymId: string, branchId: string, staffId: string): Promise<StaffBasicRow | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "user_id", "full_name", "role_code", "salary_minor", "currency", "status"
       FROM "staff"
       WHERE "gym_id" = $1::uuid AND "primary_branch_id" = $2::uuid AND "id" = $3::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId, branchId, staffId],
    );
    return extractReturningRows<StaffBasicRow>(raw)[0] ?? null;
  }

  /** Finds active branch staff who do not yet have a payroll row for the requested period_month. */
  async findStaffMissingPayroll(manager: EntityManager, gymId: string, branchId: string, month: string): Promise<StaffBasicRow[]> {
    const raw: unknown = await manager.query(
      `SELECT s."id", s."full_name", s."role_code", s."salary_minor", s."currency", s."status"
       FROM "staff" s
       WHERE s."gym_id" = $1::uuid AND s."primary_branch_id" = $2::uuid AND s."status" = 'ACTIVE' AND s."deleted_at" IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM "payrolls" p
           WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."staff_id" = s."id" AND p."period_month" = $3 AND p."deleted_at" IS NULL
         )
       ORDER BY s."id" ASC`,
      [gymId, branchId, month],
    );
    return extractReturningRows<StaffBasicRow>(raw);
  }

  /** Locks one active payroll row FOR UPDATE strictly scoped to (gymId, branchId, id). */
  async lockPayrollById(manager: EntityManager, gymId: string, branchId: string, id: string): Promise<PayrollRawRow | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "staff_id", "period_month", "total_minor", "paid_minor", "pending_minor",
              "currency", "status", "paid_at", "payment_mode", "notes"
       FROM "payrolls"
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId, branchId, id],
    );
    return extractReturningRows<PayrollRawRow>(raw)[0] ?? null;
  }

  /** Inserts a payroll record satisfying DB CHECK `pending_minor = total_minor - paid_minor`. */
  async insertPayroll(
    manager: EntityManager,
    input: {
      gymId: string; branchId: string; staffId: string; periodMonth: string;
      totalMinor: number; paidMinor: number; pendingMinor: number; currency: string;
      status: PayrollStatusCode; paidAt: Date | null; paymentMode: PayrollPaymentModeCode | null; notes: string | null;
    },
  ): Promise<string> {
    const raw: unknown = await manager.query(
      `INSERT INTO "payrolls" (
         "gym_id", "branch_id", "staff_id", "period_month", "total_minor", "paid_minor", "pending_minor",
         "currency", "status", "paid_at", "payment_mode", "notes"
       ) VALUES ($1::uuid, $2::uuid, $3::uuid, $4, $5::int, $6::int, $7::int, $8, $9::payrolls_status_enum, $10, $11, $12)
       RETURNING "id"`,
      [
        input.gymId, input.branchId, input.staffId, input.periodMonth,
        input.totalMinor, input.paidMinor, input.pendingMinor, input.currency,
        input.status, input.paidAt, input.paymentMode, input.notes,
      ],
    );
    const id = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!id) throw new Error('payrolls INSERT returned no id');
    return id;
  }

  /** Updates a payroll row maintaining exact minor-unit CHECK invariants. */
  async updatePayroll(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    id: string,
    patch: {
      totalMinor: number; paidMinor: number; pendingMinor: number;
      status: PayrollStatusCode; paidAt: Date | null; paymentMode: PayrollPaymentModeCode | null; notes: string | null;
    },
  ): Promise<boolean> {
    const raw: unknown = await manager.query(
      `UPDATE "payrolls"
       SET "total_minor" = $4::int, "paid_minor" = $5::int, "pending_minor" = $6::int,
           "status" = $7::payrolls_status_enum, "paid_at" = $8, "payment_mode" = $9, "notes" = $10, "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, id, patch.totalMinor, patch.paidMinor, patch.pendingMinor, patch.status, patch.paidAt, patch.paymentMode, patch.notes],
    );
    return extractReturningRows<{ id: string }>(raw).length === 1;
  }

  /** Writes durable outbox event + redacted audit_logs entry atomically inside the active TX. */
  async recordEventAndAudit(manager: EntityManager, input: PayrollAuditEventInput): Promise<void> {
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
      entityType: input.entityType,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
