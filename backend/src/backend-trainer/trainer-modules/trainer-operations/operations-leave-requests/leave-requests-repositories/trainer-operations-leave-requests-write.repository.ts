// RESPONSIBILITY: Atomic TENANT_DB writes for trainer leave submit and soft-withdraw with outbox & redacted audit (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> trainer_leave_requests + events_outbox + audit_logs.

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_LEAVE_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

import type {
  InsertTrainerLeaveInput,
  RawTrainerLeaveRow,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository owning mutations on TENANT_DB.trainer_leave_requests (zero hard DELETE). */
@Injectable()
export class TrainerLeaveWriteRepository {
  /** Serializes concurrent overlap checks for a trainer inside the active transaction. */
  async lockTrainerStaffRow(manager: EntityManager, gymId: string, staffId: string): Promise<void> {
    await manager.query(
      `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid FOR UPDATE`,
      [gymId, staffId],
    );
  }

  /** Inserts a new PENDING leave request and returns persisted row. */
  async insertLeave(manager: EntityManager, input: InsertTrainerLeaveInput): Promise<RawTrainerLeaveRow> {
    const rows = (await manager.query(
      `INSERT INTO "trainer_leave_requests" (
         "gym_id", "branch_id", "staff_id", "start_date", "end_date", "reason", "status"
       )
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::date, $5::date, $6, 'PENDING'::tr_leaves_status_enum)
       RETURNING "id", "staff_id", "start_date", "end_date", "reason", "status"::text AS "status", "created_at"`,
      [input.gymId, input.branchId, input.staffId, input.startDate, input.endDate, input.reason],
    )) as RawTrainerLeaveRow[];
    const inserted = rows[0];
    if (!inserted) throw new InternalServerErrorException('Unable to persist leave request.');
    return inserted;
  }

  /** Soft-withdraws a PENDING leave request (CANCELLED + deleted_at = now()); returns null on 0-row state conflict. */
  async softWithdrawPendingLeave(
    manager: EntityManager,
    gymId: string,
    staffId: string,
    leaveId: string,
  ): Promise<{ id: string } | null> {
    const raw = await manager.query(
      `UPDATE "trainer_leave_requests"
       SET "status" = 'CANCELLED'::tr_leaves_status_enum, "deleted_at" = now(), "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "staff_id" = $3::uuid
         AND "status" = 'PENDING'::tr_leaves_status_enum AND "deleted_at" IS NULL
       RETURNING "id"`,
      [leaveId, gymId, staffId],
    );
    return extractReturningRows<{ id: string }>(raw)[0] ?? null;
  }

  /** Appends durable 8-field outbox event and redacted audit log entry (raw reason omitted). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: {
      eventName: string;
      leaveId: string;
      gymId: string;
      branchId: string;
      actorId: string;
      correlationId: string;
      payload: Record<string, unknown>;
    },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.leaveId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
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
      actorRole: UserRole.TRAINER,
      action: input.eventName,
      entityType: TRAINER_LEAVE_AUDIT_ENTITY,
      entityId: input.leaveId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
