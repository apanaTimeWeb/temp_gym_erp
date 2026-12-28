// RESPONSIBILITY: Transactional TENANT_DB writes for notification read-state, Rule 111 soft-delete, outbox events, and audit_logs (Rules 8A.1, 30, 50, 99, 111).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB (strict recipient + branch/gym isolation).

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { NOTIFS_INBOX_AUDIT_ENTITY } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';

import type { NotifInboxAuditEventInput } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository preserving strict recipient isolation and soft-delete semantics (Rule 111). */
@Injectable()
export class ManagerNotifsInboxWriteRepository {
  /** Locks a single active notification owned strictly by (gymId, branchId/null, recipientUserId) FOR UPDATE. */
  async lockByIdForRecipient(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    recipientUserId: string,
    id: string,
  ): Promise<{ id: string; branchId: string | null; readAt: Date | string | null } | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "branch_id" AS "branchId", "read_at" AS "readAt"
       FROM "notifications"
       WHERE "gym_id" = $1::uuid
         AND ("branch_id" = $2::uuid OR "branch_id" IS NULL)
         AND "recipient_user_id" = $3::uuid
         AND "id" = $4::uuid
         AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId, branchId, recipientUserId, id],
    );
    return (
      extractReturningRows<{ id: string; branchId: string | null; readAt: Date | string | null }>(raw)[0] ?? null
    );
  }

  /** Marks a single notification read without overwriting an existing read_at timestamp. */
  async markReadIfUnread(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    recipientUserId: string,
    id: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "notifications"
       SET "read_at" = COALESCE("read_at", now()), "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND ("branch_id" = $2::uuid OR "branch_id" IS NULL)
         AND "recipient_user_id" = $3::uuid
         AND "id" = $4::uuid
         AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, recipientUserId, id],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Marks all unread notifications owned by caller read; returns updated count. */
  async markAllUnreadRead(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    recipientUserId: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "notifications"
       SET "read_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND ("branch_id" = $2::uuid OR "branch_id" IS NULL)
         AND "recipient_user_id" = $3::uuid
         AND "read_at" IS NULL
         AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, recipientUserId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Soft-deletes a single notification owned strictly by caller (Rule 111). */
  async softDeleteById(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    recipientUserId: string,
    id: string,
  ): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "notifications"
       SET "deleted_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid
         AND ("branch_id" = $2::uuid OR "branch_id" IS NULL)
         AND "recipient_user_id" = $3::uuid
         AND "id" = $4::uuid
         AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, branchId, recipientUserId, id],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  /** Atomically appends a durable outbox event and redacted audit_logs entry inside active TX (Rules 8A.1, 30). */
  async recordEventAndAudit(
    manager: EntityManager,
    input: NotifInboxAuditEventInput,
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
      actorRole: input.actorRole,
      action: input.eventName,
      entityType: NOTIFS_INBOX_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
