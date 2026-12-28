// RESPONSIBILITY: Atomic TENANT_DB writes for diet_plans CRUD, deletion-request flagging, assigned_diet_plans upsert, outbox & audit logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> diet_plans / assigned_diet_plans + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import {
  TrainerDietAlreadyDeletionRequestedException,
  TrainerDietDuplicateTitleException,
  TrainerDietNotFoundException,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-exceptions/trainer-coaching-diet-library-and-assignments.exceptions';

import type {
  RawTrainerDietPlanRow,
  TrainerDietInsertParams,
  TrainerDietUpdateParams,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-types/trainer-coaching-diet-library-and-assignments.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const RETURNING_COLS = `"id", "title", "goal", "calories_target", "protein_g", "carbs_g", "fats_g", "description", "is_active", "deletion_requested", "deletion_reason", "plan_json", "created_by_name"`;

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown; driverError?: { code?: unknown } }).code ??
    (err as { driverError?: { code?: unknown } }).driverError?.code;
  return code === '23505';
}

/** Write repository enforcing tenant predicates, PG 23505 -> 409 mapping, and atomic outbox/audit writes. */
@Injectable()
export class TrainerDietWriteRepository {
  /** Inserts a new gym diet plan mapping unique violation to 409. */
  async insertDietPlan(manager: EntityManager, input: TrainerDietInsertParams): Promise<RawTrainerDietPlanRow> {
    try {
      const raw: unknown = await manager.query(
        `INSERT INTO "diet_plans" (
           "gym_id", "branch_id", "title", "goal", "calories_target", "protein_g", "carbs_g", "fats_g",
           "description", "is_active", "deletion_requested", "plan_json", "created_by_id", "created_by_name", "updated_by_id"
         )
         VALUES ($1::uuid, $2::uuid, $3, $4, $5::int, $6::int, $7::int, $8::int, $9, true, false, $10::jsonb, $11::uuid, $12, $11::uuid)
         RETURNING ${RETURNING_COLS}`,
        [input.gymId, input.branchId, input.title, input.goal, input.caloriesTarget, input.proteinG, input.carbsG, input.fatsG, input.description, JSON.stringify({ meals: input.meals }), input.actorUserId, input.actorName],
      );
      const row = extractReturningRows<RawTrainerDietPlanRow>(raw)[0];
      if (!row) throw new TrainerDietNotFoundException();
      return row;
    } catch (error) {
      if (isPgUniqueViolation(error)) throw new TrainerDietDuplicateTitleException();
      throw error;
    }
  }

  /** Updates diet plan fields strictly within gym_id scope. */
  async updateDietPlan(manager: EntityManager, input: TrainerDietUpdateParams): Promise<RawTrainerDietPlanRow> {
    try {
      const raw: unknown = await manager.query(
        `UPDATE "diet_plans"
         SET "title" = $3, "goal" = $4, "calories_target" = $5::int, "protein_g" = $6::int,
             "carbs_g" = $7::int, "fats_g" = $8::int, "description" = $9, "plan_json" = $10::jsonb,
             "updated_by_id" = $11::uuid, "updated_at" = now()
         WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
         RETURNING ${RETURNING_COLS}`,
        [input.id, input.gymId, input.title, input.goal, input.caloriesTarget, input.proteinG, input.carbsG, input.fatsG, input.description, JSON.stringify({ meals: input.meals }), input.actorUserId],
      );
      const row = extractReturningRows<RawTrainerDietPlanRow>(raw)[0];
      if (!row) throw new TrainerDietNotFoundException();
      return row;
    } catch (error) {
      if (isPgUniqueViolation(error)) throw new TrainerDietDuplicateTitleException();
      throw error;
    }
  }

  /** Flags a diet plan for manager-approved deletion (guards duplicate pending request with 409). */
  async flagDeletionRequested(manager: EntityManager, gymId: string, actorUserId: string, id: string, reason: string): Promise<RawTrainerDietPlanRow> {
    const raw: unknown = await manager.query(
      `UPDATE "diet_plans"
       SET "deletion_requested" = true, "deletion_reason" = $4, "updated_by_id" = $3::uuid, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL AND "deletion_requested" = false
       RETURNING ${RETURNING_COLS}`,
      [id, gymId, actorUserId, reason],
    );
    const row = extractReturningRows<RawTrainerDietPlanRow>(raw)[0];
    if (row) return row;
    const exists = (await manager.query(
      `SELECT "deletion_requested" FROM "diet_plans" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [id, gymId],
    )) as Array<{ deletion_requested: boolean }>;
    if (exists.length === 0) throw new TrainerDietNotFoundException();
    throw new TrainerDietAlreadyDeletionRequestedException();
  }

  /** Assigns a diet plan to a member by inserting or refreshing the active assigned_diet_plans row. */
  async assignDietToMember(manager: EntityManager, gymId: string, branchId: string | null, memberId: string, dietPlanId: string, startDate: string): Promise<void> {
    await manager.query(
      `UPDATE "assigned_diet_plans" SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, memberId],
    );
    await manager.query(
      `INSERT INTO "assigned_diet_plans" ("gym_id", "branch_id", "member_id", "diet_plan_id", "start_date", "end_date")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, NULL)`,
      [gymId, branchId, memberId, dietPlanId, startDate],
    );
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
