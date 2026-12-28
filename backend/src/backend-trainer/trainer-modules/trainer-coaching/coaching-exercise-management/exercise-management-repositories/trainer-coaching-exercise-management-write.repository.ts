// RESPONSIBILITY: Atomic TENANT_DB writes for exercises CRUD, soft-delete, outbox events, and redacted audit logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> exercises + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_EXERCISE_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';
import {
  TrainerExerciseDuplicateNameException,
  TrainerExerciseNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-exceptions/trainer-coaching-exercise-management.exceptions';

import type {
  RawTrainerExerciseRow,
  TrainerExerciseDifficultyDb,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-types/trainer-coaching-exercise-management.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const RETURNING_COLS = `"id", "name", "muscle_group", "muscle_groups", "equipment", "difficulty"::text AS "difficulty", "category", "instructions", "deleted_at"`;

export interface ExerciseCreateInput {
  gymId: string;
  branchId: string | null;
  actorId: string;
  name: string;
  muscleGroup: string;
  muscleGroups: string[];
  category: string | null;
  equipment: string | null;
  difficulty: TrainerExerciseDifficultyDb;
  instructions: string | null;
}

export interface ExercisePatchInput {
  name?: string;
  muscleGroup?: string;
  muscleGroups?: string[];
  category?: string;
  equipment?: string;
  difficulty?: TrainerExerciseDifficultyDb;
  instructions?: string;
}

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown; driverError?: { code?: unknown } }).code ??
    (err as { driverError?: { code?: unknown } }).driverError?.code;
  return code === '23505';
}

/** Write repository enforcing tenant predicates, PG 23505 -> 409 mapping, and Rule 29 soft deletes. */
@Injectable()
export class TrainerExerciseWriteRepository {
  /** Inserts a new exercise row returning full created record (maps unique violation to 409). */
  async createExercise(manager: EntityManager, input: ExerciseCreateInput): Promise<RawTrainerExerciseRow> {
    try {
      const raw: unknown = await manager.query(
        `INSERT INTO "exercises" ("gym_id", "branch_id", "name", "muscle_group", "muscle_groups", "equipment", "difficulty", "category", "instructions", "created_by_id", "updated_by_id")
         VALUES ($1::uuid, $2::uuid, $3, $4, $5::jsonb, $6, $7::exercises_difficulty_enum, $8, $9, $10::uuid, $10::uuid)
         RETURNING ${RETURNING_COLS}`,
        [input.gymId, input.branchId, input.name, input.muscleGroup, JSON.stringify(input.muscleGroups), input.equipment, input.difficulty, input.category, input.instructions, input.actorId],
      );
      const row = extractReturningRows<RawTrainerExerciseRow>(raw)[0];
      if (!row) throw new TrainerExerciseNotFoundException();
      return row;
    } catch (error) {
      if (isPgUniqueViolation(error)) throw new TrainerExerciseDuplicateNameException();
      throw error;
    }
  }

  /** Updates allowlisted exercise columns strictly inside gym_id scope. */
  async updateExercise(manager: EntityManager, gymId: string, actorId: string, id: string, patch: ExercisePatchInput): Promise<RawTrainerExerciseRow> {
    const sets: string[] = [];
    const values: unknown[] = [id, gymId, actorId];
    const add = (expr: string, val: unknown): void => {
      if (val === undefined) return;
      values.push(val);
      sets.push(expr.replace('?', `$${values.length}`));
    };
    add('"name" = ?', patch.name);
    add('"muscle_group" = ?', patch.muscleGroup);
    add('"muscle_groups" = ?::jsonb', patch.muscleGroups ? JSON.stringify(patch.muscleGroups) : undefined);
    add('"category" = ?', patch.category);
    add('"equipment" = ?', patch.equipment);
    add('"difficulty" = ?::exercises_difficulty_enum', patch.difficulty);
    add('"instructions" = ?', patch.instructions);
    sets.push(`"updated_by_id" = $3::uuid`, `"updated_at" = now()`);
    try {
      const raw: unknown = await manager.query(
        `UPDATE "exercises" SET ${sets.join(', ')}
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
         RETURNING ${RETURNING_COLS}`,
        values,
      );
      const row = extractReturningRows<RawTrainerExerciseRow>(raw)[0];
      if (!row) throw new TrainerExerciseNotFoundException();
      return row;
    } catch (error) {
      if (isPgUniqueViolation(error)) throw new TrainerExerciseDuplicateNameException();
      throw error;
    }
  }

  /** Soft-deletes an active exercise row inside gym_id scope (Rule 29 — never hard DELETE). */
  async softDeleteExercise(manager: EntityManager, gymId: string, actorId: string, id: string): Promise<void> {
    const raw: unknown = await manager.query(
      `UPDATE "exercises" SET "deleted_at" = now(), "updated_by_id" = $3::uuid, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [id, gymId, actorId],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) throw new TrainerExerciseNotFoundException();
  }

  /** Appends durable 8-field outbox event and redacted audit log entry inside active TX. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: { eventName: string; gymId: string; branchId: string | null; actorId: string; exerciseId: string; correlationId: string; payload: Record<string, unknown> },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(), eventName: input.eventName, eventVersion: 1, gymId: input.gymId,
      branchId: input.branchId, aggregateId: input.exerciseId, correlationId: input.correlationId,
      occurredAt: new Date(), payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);
    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId, branchId: input.branchId, actorId: input.actorId, actorRole: UserRole.TRAINER,
      action: input.eventName, entityType: TRAINER_EXERCISE_AUDIT_ENTITY, entityId: input.exerciseId,
      oldValue: null, newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
