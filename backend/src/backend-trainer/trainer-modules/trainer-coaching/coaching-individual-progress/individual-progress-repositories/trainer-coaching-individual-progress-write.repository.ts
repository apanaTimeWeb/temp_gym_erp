// RESPONSIBILITY: Atomic TENANT_DB writes for member_progress_logs CRUD, soft-delete, outbox & redacted audit logs (Rules 8A.1, 29, 30, 53, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> member_progress_logs + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_PROGRESS_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';
import { TrainerProgressEntryNotFoundException } from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-exceptions/trainer-coaching-individual-progress.exceptions';

import type {
  ProgressMeasurementsJson,
  RawProgressLogRow,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-types/trainer-coaching-individual-progress.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

const RETURNING_COLS = `"id", "member_id", "trainer_staff_id", "recorded_date", "weight_grams", "body_fat_bps", "measurements_json", "medical_notes_encrypted"`;

export interface ProgressInsertInput {
  gymId: string;
  branchId: string;
  memberId: string;
  trainerStaffId: string;
  recordedDate: string;
  weightGrams: number;
  bodyFatBps: number | null;
  measurementsJson: ProgressMeasurementsJson;
  medicalNotesEncrypted: string | null;
}

export interface ProgressUpdateInput {
  gymId: string;
  memberId: string;
  entryId: string;
  recordedDate: string;
  weightGrams: number;
  bodyFatBps: number | null;
  measurementsJson: ProgressMeasurementsJson;
  medicalNotesEncrypted: string | null;
}

/** Write repository enforcing tenant predicates, AES-encrypted notes column, and Rule 29 soft deletes. */
@Injectable()
export class TrainerProgressWriteRepository {
  /** Inserts a new progress entry returning persisted row. */
  async insertEntry(manager: EntityManager, input: ProgressInsertInput): Promise<RawProgressLogRow> {
    const raw: unknown = await manager.query(
      `INSERT INTO "member_progress_logs" (
         "gym_id", "branch_id", "member_id", "trainer_staff_id",
         "recorded_date", "weight_grams", "body_fat_bps", "measurements_json", "medical_notes_encrypted"
       )
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::date, $6::int, $7::int, $8::jsonb, $9)
       RETURNING ${RETURNING_COLS}`,
      [input.gymId, input.branchId, input.memberId, input.trainerStaffId, input.recordedDate, input.weightGrams, input.bodyFatBps, JSON.stringify(input.measurementsJson), input.medicalNotesEncrypted],
    );
    const row = extractReturningRows<RawProgressLogRow>(raw)[0];
    if (!row) throw new TrainerProgressEntryNotFoundException();
    return row;
  }

  /** Updates an existing non-deleted progress entry scoped strictly to gym_id and member_id. */
  async updateEntry(manager: EntityManager, input: ProgressUpdateInput): Promise<RawProgressLogRow> {
    const raw: unknown = await manager.query(
      `UPDATE "member_progress_logs"
       SET "recorded_date" = $4::date, "weight_grams" = $5::int, "body_fat_bps" = $6::int,
           "measurements_json" = $7::jsonb, "medical_notes_encrypted" = $8, "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "member_id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING ${RETURNING_COLS}`,
      [input.entryId, input.gymId, input.memberId, input.recordedDate, input.weightGrams, input.bodyFatBps, JSON.stringify(input.measurementsJson), input.medicalNotesEncrypted],
    );
    const row = extractReturningRows<RawProgressLogRow>(raw)[0];
    if (!row) throw new TrainerProgressEntryNotFoundException();
    return row;
  }

  /** Soft-deletes a progress entry preserving historical record (Rule 29). */
  async softDeleteEntry(manager: EntityManager, gymId: string, memberId: string, entryId: string): Promise<void> {
    const raw: unknown = await manager.query(
      `UPDATE "member_progress_logs" SET "deleted_at" = now(), "updated_at" = now()
       WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "member_id" = $3::uuid AND "deleted_at" IS NULL
       RETURNING "id"`,
      [entryId, gymId, memberId],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) throw new TrainerProgressEntryNotFoundException();
  }

  /** Appends durable 8-field outbox event and redacted audit log entry (never stores notes plaintext). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: { eventName: string; entryId: string; gymId: string; branchId: string | null; actorId: string; correlationId: string; payload: Record<string, unknown> },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(), eventName: input.eventName, eventVersion: 1, gymId: input.gymId,
      branchId: input.branchId, aggregateId: input.entryId, correlationId: input.correlationId,
      occurredAt: new Date(), payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING, attempts: 0, publishedAt: null, lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outbox);
    const audit: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: input.gymId, branchId: input.branchId, actorId: input.actorId, actorRole: UserRole.TRAINER,
      action: input.eventName, entityType: TRAINER_PROGRESS_AUDIT_ENTITY, entityId: input.entryId,
      oldValue: null, newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId, ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
