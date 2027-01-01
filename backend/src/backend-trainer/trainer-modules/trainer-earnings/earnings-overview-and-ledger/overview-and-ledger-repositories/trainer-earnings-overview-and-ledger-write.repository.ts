// RESPONSIBILITY: Atomic TENANT_DB writes submitting PENDING salary_advances requests with outbox & redacted audit (Rules 8A.1, 22, 30, 109, 119).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> salary_advances + events_outbox + audit_logs.

import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_EARNINGS_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

import type { InsertSalaryAdvanceInput } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-types/trainer-earnings-overview-and-ledger.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository inserting PENDING advance requests only (ledger_entries posted on admin/manager disbursement). */
@Injectable()
export class TrainerEarningsWriteRepository {
  /** Serializes concurrent pending-advance checks for a trainer inside the active transaction. */
  async lockTrainerStaffRow(manager: EntityManager, gymId: string, staffId: string): Promise<void> {
    await manager.query(
      `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid FOR UPDATE`,
      [gymId, staffId],
    );
  }

  /** Inserts a PENDING salary advance row in integer minor units + ISO-4217 currency. */
  async insertPendingAdvance(manager: EntityManager, input: InsertSalaryAdvanceInput): Promise<string> {
    const rawResult: unknown = await manager.query(
      `INSERT INTO "salary_advances" (
         "gym_id", "branch_id", "staff_id", "amount_minor", "currency",
         "reason", "notes", "recorded_by_user_id", "status"
       )
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::int, $5, $6, $7, $8::uuid, 'PENDING'::salary_advances_status_enum)
       RETURNING "id"`,
      [
        input.gymId,
        input.branchId,
        input.staffId,
        input.amountMinor,
        input.currency,
        input.reason,
        input.notes,
        input.recordedByUserId,
      ],
    );
    const rows = extractReturningRows<{ id: string }>(rawResult);
    const insertedId = rows[0]?.id;
    if (!insertedId) {
      throw new InternalServerErrorException('Unable to persist salary advance request.');
    }
    return insertedId;
  }

  /** Appends durable 8-field outbox event and redacted audit log entry (raw reason omitted). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: {
      eventName: string;
      advanceId: string;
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
      aggregateId: input.advanceId,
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
      entityType: TRAINER_EARNINGS_AUDIT_ENTITY,
      entityId: input.advanceId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
