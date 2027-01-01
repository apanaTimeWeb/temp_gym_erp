// RESPONSIBILITY: Atomic TENANT_DB writes for coaching_sessions CRUD, soft-cancel, status transitions, outbox & audit logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> coaching_sessions + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_SESSION_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';
import {
  TrainerSessionInvalidStateException,
  TrainerSessionNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-exceptions/trainer-coaching-sessions.exceptions';

import type { TrainerSessionDbStatus } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-types/trainer-coaching-sessions.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

export interface SessionInsertInput {
  gymId: string;
  branchId: string;
  memberId: string;
  trainerStaffId: string;
  scheduledAt: Date;
  durationMinutes: number;
  notes: string | null;
}

export interface SessionUpdateInput {
  gymId: string;
  trainerStaffId: string;
  id: string;
  scheduledAt: Date;
  durationMinutes: number;
  notes: string | null;
}

/** Write repository enforcing tenant & trainer ownership predicates and Rule 29 soft deletes. */
@Injectable()
export class TrainerSessionWriteRepository {
  /** Serializes concurrent overlap checks for a trainer inside the active transaction. */
  async lockTrainerStaffRow(manager: EntityManager, gymId: string, staffId: string): Promise<void> {
    await manager.query(
      `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid FOR UPDATE`,
      [gymId, staffId],
    );
  }

  /** Inserts a new coaching session row returning its UUID. */
  async insertSession(manager: EntityManager, input: SessionInsertInput): Promise<string> {
    const raw: unknown = await manager.query(
      `INSERT INTO "coaching_sessions" (
         "gym_id", "branch_id", "member_id", "trainer_staff_id",
         "scheduled_at", "duration_minutes", "status", "notes"
       )
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::timestamptz, $6::int, 'SCHEDULED'::coach_sess_status_enum, $7)
       RETURNING "id"`,
      [input.gymId, input.branchId, input.memberId, input.trainerStaffId, input.scheduledAt.toISOString(), input.durationMinutes, input.notes],
    );
    const row = extractReturningRows<{ id: string }>(raw)[0];
    if (!row) throw new TrainerSessionNotFoundException();
    return row.id;
  }

  /** Reschedules / updates duration / notes on a SCHEDULED session owned by this trainer. */
  async updateSession(manager: EntityManager, input: SessionUpdateInput): Promise<void> {
    const raw: unknown = await manager.query(
      `UPDATE "coaching_sessions"
       SET "scheduled_at" = $4::timestamptz, "duration_minutes" = $5::int, "notes" = $6, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "trainer_staff_id" = $3::uuid
         AND "deleted_at" IS NULL AND "status" = 'SCHEDULED'::coach_sess_status_enum
       RETURNING "id"`,
      [input.id, input.gymId, input.trainerStaffId, input.scheduledAt.toISOString(), input.durationMinutes, input.notes],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) {
      throw new TrainerSessionNotFoundException();
    }
  }

  /** Transitions session status (COMPLETED or MISSED) strictly from SCHEDULED inside gym + trainer scope. */
  async updateSessionStatus(
    manager: EntityManager,
    gymId: string,
    trainerStaffId: string,
    id: string,
    status: TrainerSessionDbStatus,
  ): Promise<void> {
    const raw: unknown = await manager.query(
      `UPDATE "coaching_sessions"
       SET "status" = $4::coach_sess_status_enum, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "trainer_staff_id" = $3::uuid
         AND "deleted_at" IS NULL AND "status" = 'SCHEDULED'::coach_sess_status_enum
       RETURNING "id"`,
      [id, gymId, trainerStaffId, status],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) {
      const exists = extractReturningRows<{ id: string }>(
        await manager.query(
          `SELECT "id" FROM "coaching_sessions"
           WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "trainer_staff_id" = $3::uuid AND "deleted_at" IS NULL
           LIMIT 1`,
          [id, gymId, trainerStaffId],
        ),
      );
      if (exists.length === 0) throw new TrainerSessionNotFoundException();
      throw new TrainerSessionInvalidStateException();
    }
  }

  /** Atomically decrements the oldest active PT assignment balance when a coaching session completes (IMP-0067). */
  async decrementActivePtAssignment(
    manager: EntityManager,
    gymId: string,
    memberId: string,
    trainerStaffId: string,
  ): Promise<string | null> {
    const found = extractReturningRows<{ id: string; remaining_sessions: number }>(
      await manager.query(
        `SELECT "id", "remaining_sessions"
         FROM "pt_assignments"
         WHERE "gym_id" = $1::uuid
           AND "member_id" = $2::uuid
           AND "trainer_staff_id" = $3::uuid
           AND "deleted_at" IS NULL
           AND "status"::text = 'ACTIVE'
           AND "remaining_sessions" > 0
           AND ("end_date" IS NULL OR "end_date" >= CURRENT_DATE)
         ORDER BY "end_date" ASC NULLS LAST, "created_at" ASC
         LIMIT 1
         FOR UPDATE`,
        [gymId, memberId, trainerStaffId],
      ),
    )[0];
    if (!found) return null;
    await manager.query(
      `UPDATE "pt_assignments"
       SET "remaining_sessions" = GREATEST(0, "remaining_sessions" - 1),
           "completed_sessions" = COALESCE("completed_sessions", 0) + 1,
           "status" = CASE WHEN "remaining_sessions" - 1 <= 0 THEN 'COMPLETED'::pt_assignments_status_enum ELSE "status" END,
           "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid`,
      [found.id, gymId],
    );
    return found.id;
  }

  /** Soft-cancels a SCHEDULED session preserving historical record (Rule 29 — zero physical DELETE). */
  async cancelSession(manager: EntityManager, gymId: string, trainerStaffId: string, id: string): Promise<void> {
    const raw: unknown = await manager.query(
      `UPDATE "coaching_sessions"
       SET "status" = 'CANCELLED'::coach_sess_status_enum, "deleted_at" = now(), "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "trainer_staff_id" = $3::uuid
         AND "deleted_at" IS NULL AND "status" = 'SCHEDULED'::coach_sess_status_enum
       RETURNING "id"`,
      [id, gymId, trainerStaffId],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) {
      const exists = extractReturningRows<{ id: string }>(
        await manager.query(
          `SELECT "id" FROM "coaching_sessions"
           WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "trainer_staff_id" = $3::uuid AND "deleted_at" IS NULL
           LIMIT 1`,
          [id, gymId, trainerStaffId],
        ),
      );
      if (exists.length === 0) throw new TrainerSessionNotFoundException();
      throw new TrainerSessionInvalidStateException();
    }
  }

  /** Appends durable 8-field outbox event and redacted audit log entry inside active TX. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: { eventName: string; sessionId: string; gymId: string; branchId: string | null; actorId: string; correlationId: string; payload: Record<string, unknown> },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(), eventName: input.eventName, eventVersion: 1, gymId: input.gymId,
      branchId: input.branchId, aggregateId: input.sessionId, correlationId: input.correlationId,
      occurredAt: new Date(), payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);
    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId, branchId: input.branchId, actorId: input.actorId, actorRole: UserRole.TRAINER,
      action: input.eventName, entityType: TRAINER_SESSION_AUDIT_ENTITY, entityId: input.sessionId,
      oldValue: null, newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
