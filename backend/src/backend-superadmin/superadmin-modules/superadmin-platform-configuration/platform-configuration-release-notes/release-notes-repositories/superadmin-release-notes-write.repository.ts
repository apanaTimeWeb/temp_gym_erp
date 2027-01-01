// RESPONSIBILITY: Atomic MASTER_DB writes for platform_release_notes, outbox, and audit_logs (Rules 8A.1, 29, 30, 99).
// FLOW: Orchestrator -> UnitOfWork -> SuperadminReleaseNotesWriteRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { RELEASE_NOTE_AUDIT_ENTITY_TYPE } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-constants/superadmin-release-notes.constants';
import { PlatformReleaseNoteEntity } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-release-notes/release-notes-repositories/platform-release-note.entity';

import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

interface LockedReleaseNoteRow {
  readonly id: string;
  readonly version: string;
  readonly title: string;
  readonly body: string;
  readonly published_at: Date | null;
}

interface AuditAndEventInput {
  readonly eventName: string;
  readonly noteId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly payload: Record<string, unknown>;
}

/** Intention-revealing write repository strictly owning platform_release_notes mutations (Rule 99). */
@Injectable()
export class SuperadminReleaseNotesWriteRepository {
  /** Inserts one release note row and returns its generated UUID. */
  async createNote(
    manager: EntityManager,
    input: { version: string; title: string; body: string; publishedAt: Date | null },
  ): Promise<string> {
    const repo = manager.getRepository(PlatformReleaseNoteEntity);
    const saved = await repo.save(
      repo.create({
        version: input.version,
        title: input.title,
        body: input.body,
        publishedAt: input.publishedAt,
      }),
    );
    return saved.id;
  }

  /** Locks one active release note row inside an active transaction to prevent race drift. */
  async lockActiveById(
    manager: EntityManager,
    noteId: string,
  ): Promise<LockedReleaseNoteRow | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "version", "title", "body", "published_at"
       FROM "platform_release_notes"
       WHERE "id" = $1::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [noteId],
    );
    return extractReturningRows<LockedReleaseNoteRow>(raw)[0] ?? null;
  }

  /** Updates mutable fields on one active release note row. */
  async updateNote(
    manager: EntityManager,
    noteId: string,
    patch: { version?: string; title?: string; body?: string; publishedAt?: Date | null },
  ): Promise<void> {
    const payload: QueryDeepPartialEntity<PlatformReleaseNoteEntity> = {};
    if (patch.version !== undefined) payload.version = patch.version;
    if (patch.title !== undefined) payload.title = patch.title;
    if (patch.body !== undefined) payload.body = patch.body;
    if (patch.publishedAt !== undefined) payload.publishedAt = patch.publishedAt;
    if (Object.keys(payload).length > 0) {
      await manager.getRepository(PlatformReleaseNoteEntity).update({ id: noteId }, payload);
    }
  }

  /** Soft-deletes one release note row without losing audit history (Rule 29). */
  async softDeleteNote(manager: EntityManager, noteId: string): Promise<void> {
    await manager.getRepository(PlatformReleaseNoteEntity).softDelete({ id: noteId });
  }

  /** Writes transactional outbox event and redacted immutable audit log atomically (Rules 8A.1 & 30). */
  async recordEventAndAudit(manager: EntityManager, input: AuditAndEventInput): Promise<void> {
    const outboxPayload: QueryDeepPartialEntity<EventsOutboxEntity> = {
      eventId: generateUuidV4(),
      eventName: input.eventName,
      eventVersion: 1,
      gymId: null,
      branchId: null,
      aggregateId: input.noteId,
      correlationId: input.correlationId,
      occurredAt: new Date(),
      payload: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      status: OutboxEventStatus.PENDING,
      attempts: 0,
      publishedAt: null,
      lastError: null,
    };
    await manager.getRepository(EventsOutboxEntity).insert(outboxPayload);

    const auditPayload: QueryDeepPartialEntity<AuditLogEntity> = {
      gymId: null,
      branchId: null,
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: RELEASE_NOTE_AUDIT_ENTITY_TYPE,
      entityId: input.noteId,
      oldValue: null,
      newValue: input.payload as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(auditPayload);
  }
}
