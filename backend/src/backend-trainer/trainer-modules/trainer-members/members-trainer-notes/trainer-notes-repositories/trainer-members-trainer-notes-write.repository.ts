// RESPONSIBILITY: Atomic TENANT_DB writes for trainer note updates, soft-deletes, outbox events, and redacted audit logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork(TENANT_DB) -> WriteRepository -> trainer_notes + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';
import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { TRAINER_NOTES_AUDIT_ENTITY } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-constants/trainer-members-trainer-notes.constants';
import { TrainerNotesNoteNotFoundException } from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-exceptions/trainer-members-trainer-notes.exceptions';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository enforcing author + member + gym isolation and soft deletes on trainer_notes. */
@Injectable()
export class TrainerNotesWriteRepository {
  /** Updates note_text for an active note owned strictly by caller on target member. */
  async updateNoteText(
    manager: EntityManager,
    input: { gymId: string; memberId: string; trainerStaffId: string; noteId: string; noteText: string },
  ): Promise<void> {
    const raw: unknown = await manager.query(
      `UPDATE "trainer_notes"
       SET "note_text" = $5, "updated_at" = now()
       WHERE "id" = $1::uuid
         AND "gym_id" = $2::uuid
         AND "member_id" = $3::uuid
         AND "trainer_staff_id" = $4::uuid
         AND "deleted_at" IS NULL
       RETURNING "id"`,
      [input.noteId, input.gymId, input.memberId, input.trainerStaffId, input.noteText],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) {
      throw new TrainerNotesNoteNotFoundException();
    }
  }

  /** Soft-deletes an active note owned strictly by caller (Rule 29 — never hard DELETE). */
  async softDeleteNote(
    manager: EntityManager,
    input: { gymId: string; memberId: string; trainerStaffId: string; noteId: string },
  ): Promise<void> {
    const raw: unknown = await manager.query(
      `UPDATE "trainer_notes"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "id" = $1::uuid
         AND "gym_id" = $2::uuid
         AND "member_id" = $3::uuid
         AND "trainer_staff_id" = $4::uuid
         AND "deleted_at" IS NULL
       RETURNING "id"`,
      [input.noteId, input.gymId, input.memberId, input.trainerStaffId],
    );
    if (extractReturningRows<{ id: string }>(raw).length === 0) {
      throw new TrainerNotesNoteNotFoundException();
    }
  }

  /** Writes canonical 8-field outbox event and redacted immutable audit log inside active TX. */
  async recordEventAndAudit(
    manager: EntityManager,
    input: {
      eventName: string;
      gymId: string;
      branchId: string | null;
      actorId: string;
      noteId: string;
      memberId: string;
      correlationId: string;
      newValue: Record<string, unknown>;
    },
  ): Promise<void> {
    const outbox: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: input.gymId,
      branchId: input.branchId,
      aggregateId: input.noteId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: {
        noteId: input.noteId,
        memberId: input.memberId,
      } as QueryDeepPartialEntity<Record<string, unknown>>,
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
      entityType: TRAINER_NOTES_AUDIT_ENTITY,
      entityId: input.noteId,
      oldValue: null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
