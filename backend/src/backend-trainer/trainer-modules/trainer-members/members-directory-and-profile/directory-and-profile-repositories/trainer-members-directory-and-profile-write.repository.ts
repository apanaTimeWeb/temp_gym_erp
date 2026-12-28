// RESPONSIBILITY: Transactional TENANT_DB writes for member profile updates, diet/workout assignments, notes, outbox, and redacted audit (Rules 8A.1, 30, 39A, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TrainerMembersMemberNotFoundException } from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-exceptions/trainer-members-directory-and-profile.exceptions';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

export interface MemberFieldPatchInput {
  fullName?: string;
  email?: string;
  phone?: string;
  gender?: string;
  address?: string;
  bloodGroup?: string;
  medicalHistory?: string;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
}

/** Write repository preserving explicit field allowlists, tenant predicates, and redacted audits. */
@Injectable()
export class TrainerMembersWriteRepository {
  /** Updates allowlisted non-financial member profile columns atomically. */
  async updateMemberFields(
    manager: EntityManager,
    gymId: string,
    memberId: string,
    patch: MemberFieldPatchInput,
  ): Promise<string[]> {
    const sets: string[] = [];
    const values: unknown[] = [memberId, gymId];
    const changed: string[] = [];
    const pushCol = (col: string, val: unknown, field: string): void => {
      if (val === undefined) return;
      values.push(val);
      sets.push(`"${col}" = $${values.length}`);
      changed.push(field);
    };
    pushCol('full_name', patch.fullName, 'name');
    pushCol('email', patch.email, 'email');
    pushCol('phone', patch.phone, 'phone');
    pushCol('gender', patch.gender, 'gender');
    pushCol('address', patch.address, 'address');
    pushCol('blood_group', patch.bloodGroup, 'bloodGroup');
    pushCol('medical_history', patch.medicalHistory, 'medicalHistory');
    pushCol('emergency_contact_name', patch.emergencyContactName, 'emergencyContactName');
    pushCol('emergency_contact_phone', patch.emergencyContactPhone, 'emergencyContactPhone');
    if (sets.length === 0) return changed;

    sets.push(`"updated_at" = now()`);
    const raw: unknown = await manager.query(
      `UPDATE "members" SET ${sets.join(', ')}
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      values,
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) {
      throw new TrainerMembersMemberNotFoundException();
    }
    return changed;
  }

  /** Soft-closes prior active diet assignments and inserts the new assignment when non-null. */
  async replaceAssignedDiet(
    manager: EntityManager,
    gymId: string,
    memberId: string,
    dietPlanId: string | null,
  ): Promise<void> {
    await manager.query(
      `UPDATE "assigned_diet_plans" SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, memberId],
    );
    if (!dietPlanId) return;
    await manager.query(
      `INSERT INTO "assigned_diet_plans" ("gym_id", "member_id", "diet_plan_id", "start_date")
       VALUES ($1::uuid, $2::uuid, $3::uuid, CURRENT_DATE)`,
      [gymId, memberId, dietPlanId],
    );
  }

  /** Soft-closes prior active workout assignments and inserts the new assignment when non-null. */
  async replaceAssignedWorkout(
    manager: EntityManager,
    gymId: string,
    memberId: string,
    workoutPlanId: string | null,
  ): Promise<void> {
    await manager.query(
      `UPDATE "assigned_workout_plans" SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "member_id" = $2::uuid AND "deleted_at" IS NULL`,
      [gymId, memberId],
    );
    if (!workoutPlanId) return;
    await manager.query(
      `INSERT INTO "assigned_workout_plans" ("gym_id", "member_id", "workout_plan_id", "start_date")
       VALUES ($1::uuid, $2::uuid, $3::uuid, CURRENT_DATE)`,
      [gymId, memberId, workoutPlanId],
    );
  }

  /** Inserts a new trainer observation note into TENANT_DB.trainer_notes (no duplicate DDL). */
  async insertTrainerNote(
    manager: EntityManager,
    input: { gymId: string; branchId: string; memberId: string; trainerStaffId: string; noteText: string },
  ): Promise<string> {
    const raw: unknown = await manager.query(
      `INSERT INTO "trainer_notes" ("gym_id", "branch_id", "member_id", "trainer_staff_id", "note_text")
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5)
       RETURNING "id"`,
      [input.gymId, input.branchId, input.memberId, input.trainerStaffId, input.noteText],
    );
    const id = extractReturningRows<{ id: string }>(raw)[0]?.id;
    if (!id) throw new TrainerMembersMemberNotFoundException();
    return id;
  }

  /** Inserts durable 8-field outbox event and redacted immutable audit log inside active TX. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: {
      eventName: string;
      gymId: string;
      branchId: string | null;
      actorId: string;
      entityType: string;
      aggregateId: string;
      correlationId: string;
      eventPayload: Record<string, unknown>;
      newValue: Record<string, unknown>;
    },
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
      actorRole: UserRole.TRAINER,
      action: input.eventName,
      entityType: input.entityType,
      entityId: input.aggregateId,
      oldValue: null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
