// RESPONSIBILITY: Atomic TENANT_DB writes for workout_plans CRUD, assigned_workout_plans batch assign, outbox events, and redacted audit logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> workout_plans / assigned_workout_plans + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  TrainerWorkoutPlanDuplicateTitleException,
  TrainerWorkoutPlanNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-exceptions/trainer-coaching-workout-plans.exceptions';

import type {
  RawTrainerWorkoutPlanRow,
  TrainerWorkoutPlanInsertParams,
  TrainerWorkoutPlanUpdateParams,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-types/trainer-coaching-workout-plans.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const RETURNING_COLS = `"id", "title", "goal", "level"::text AS "level", "days_count", "exercises_count", "duration", "tags", "is_active", "plan_json", "created_at", "updated_at"`;

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown; driverError?: { code?: unknown } }).code ??
    (err as { driverError?: { code?: unknown } }).driverError?.code;
  return code === '23505';
}

/** Write repository enforcing tenant predicates, PG 23505 -> 409 mapping, and Rule 29 soft deletes. */
@Injectable()
export class TrainerWorkoutPlanWriteRepository {
  /** Inserts a new workout plan row and maps UQ_workout_plans_gym_title_active violation to 409. */
  async insertPlan(manager: EntityManager, input: TrainerWorkoutPlanInsertParams): Promise<RawTrainerWorkoutPlanRow> {
    try {
      const raw: unknown = await manager.query(
        `INSERT INTO "workout_plans" (
           "gym_id", "branch_id", "title", "goal", "level", "days_count", "exercises_count", "duration", "tags", "is_active", "plan_json", "created_by_id", "updated_by_id"
         )
         VALUES ($1::uuid, $2::uuid, $3, $4, $5::workout_plans_level_enum, $6::int, $7::int, $8, $9::jsonb, true, $10::jsonb, $11::uuid, $11::uuid)
         RETURNING ${RETURNING_COLS}`,
        [input.gymId, input.branchId, input.title, input.goalColumn, input.level, input.daysCount, input.exercisesCount, input.duration, JSON.stringify(input.tags), JSON.stringify(input.planJson), input.actorUserId],
      );
      const row = extractReturningRows<RawTrainerWorkoutPlanRow>(raw)[0];
      if (!row) throw new TrainerWorkoutPlanNotFoundException();
      return row;
    } catch (error) {
      if (isPgUniqueViolation(error)) throw new TrainerWorkoutPlanDuplicateTitleException();
      throw error;
    }
  }

  /** Replaces validated workout plan fields strictly inside gym_id scope. */
  async updatePlan(manager: EntityManager, input: TrainerWorkoutPlanUpdateParams): Promise<RawTrainerWorkoutPlanRow> {
    try {
      const raw: unknown = await manager.query(
        `UPDATE "workout_plans"
         SET "title" = $3, "goal" = $4, "level" = $5::workout_plans_level_enum, "days_count" = $6::int,
             "exercises_count" = $7::int, "duration" = $8, "tags" = $9::jsonb, "plan_json" = $10::jsonb,
             "updated_by_id" = $11::uuid, "updated_at" = now()
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
         RETURNING ${RETURNING_COLS}`,
        [input.id, input.gymId, input.title, input.goalColumn, input.level, input.daysCount, input.exercisesCount, input.duration, JSON.stringify(input.tags), JSON.stringify(input.planJson), input.actorUserId],
      );
      const row = extractReturningRows<RawTrainerWorkoutPlanRow>(raw)[0];
      if (!row) throw new TrainerWorkoutPlanNotFoundException();
      return row;
    } catch (error) {
      if (isPgUniqueViolation(error)) throw new TrainerWorkoutPlanDuplicateTitleException();
      throw error;
    }
  }

  /** Soft-deletes a workout plan template (Rule 29 — historical assignments remain intact). */
  async softDeletePlan(manager: EntityManager, gymId: string, actorUserId: string, id: string): Promise<void> {
    const raw: unknown = await manager.query(
      `UPDATE "workout_plans" SET "deleted_at" = now(), "is_active" = false, "updated_by_id" = $3::uuid, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL RETURNING "id"`,
      [id, gymId, actorUserId],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) throw new TrainerWorkoutPlanNotFoundException();
  }

  /** Inserts active workout plan assignments for verified members inside one TX (idempotent per active pair). */
  async upsertMemberAssignments(manager: EntityManager, gymId: string, branchId: string | null, workoutPlanId: string, memberIds: string[], startDate: string): Promise<void> {
    for (const memberId of memberIds) {
      const existing = (await manager.query(
        `SELECT "id" FROM "assigned_workout_plans"
         WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "workout_plan_id" = $3::uuid AND "deleted_at" IS NULL LIMIT 1`,
        [gymId, memberId, workoutPlanId],
      )) as Array<{ id: string }>;
      if (existing.length > 0) {
        await manager.query(
          `UPDATE "assigned_workout_plans" SET "start_date" = $2::date, "updated_at" = now()
           WHERE "id" = $1::uuid AND "gym_id" = $3::uuid AND "deleted_at" IS NULL`,
          [existing[0]!.id, startDate, gymId],
        );
        continue;
      }
      await manager.query(
        `INSERT INTO "assigned_workout_plans" ("gym_id", "branch_id", "member_id", "workout_plan_id", "start_date", "end_date")
         VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, NULL)`,
        [gymId, branchId, memberId, workoutPlanId, startDate],
      );
    }
  }

  /** Appends durable 8-field outbox event and redacted audit log entry inside active TX. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: { eventName: string; entityType: string; entityId: string; gymId: string; branchId: string | null; actorId: string; correlationId: string; payload: Record<string, unknown> },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(), eventName: input.eventName, eventVersion: 1, gymId: input.gymId,
      branchId: input.branchId, aggregateId: input.entityId, correlationId: input.correlationId,
      occurredAt: new Date(), payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);
    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId, branchId: input.branchId, actorId: input.actorId, actorRole: UserRole.TRAINER,
      action: input.eventName, entityType: input.entityType, entityId: input.entityId,
      oldValue: null, newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
