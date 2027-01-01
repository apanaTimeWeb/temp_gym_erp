// RESPONSIBILITY: Transactional TENANT_DB writes for notification read-state updates, events_outbox, and audit_logs (Rules 0A.2, 8A.1, 30, 50, 99, 111).
// FLOW: Orchestrator -> UnitOfWork -> WriteRepo -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { AuditLogEntity } from '@/core/entities/audit-log.entity';
import { EventsOutboxEntity, OutboxEventStatus } from '@/core/entities/events-outbox.entity';
import { getCurrentRequestContext } from '@/core/middleware/request-context-storage';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { NOTIFICATIONS_AUDIT_ENTITY } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-constants/admin-communication-notifications-center.constants';

import type { NotificationAuditEventInput } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-types/admin-communication-notifications-center.types';
import type { EntityManager } from 'typeorm';
import type { QueryDeepPartialEntity } from 'typeorm/query-builder/QueryPartialEntity';

/** Write repository preserving recipient isolation and immutable first `read_at` timestamps. */
@Injectable()
export class AdminCommNotifsWriteRepository {
  /** Locks notification owned strictly by `(gymId, recipientUserId)` FOR UPDATE. */
  async lockByIdForRecipient(
    manager: EntityManager,
    gymId: string,
    recipientUserId: string,
    id: string,
  ): Promise<{ id: string; branchId: string | null; readAt: Date | string | null } | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "branch_id" AS "branchId", "read_at" AS "readAt"
       FROM "notifications"
       WHERE "gym_id" = $1::uuid AND "recipient_user_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL
       FOR UPDATE`,
      [gymId, recipientUserId, id],
    );
    return extractReturningRows<{ id: string; branchId: string | null; readAt: Date | string | null }>(raw)[0] ?? null;
  }

  /** Marks single notification read without overwriting an existing `read_at` timestamp. */
  async markReadIfUnread(manager: EntityManager, gymId: string, recipientUserId: string, id: string): Promise<void> {
    await manager.query(
      `UPDATE "notifications"
       SET "read_at" = COALESCE("read_at", now()), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "recipient_user_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL`,
      [gymId, recipientUserId, id],
    );
  }

  /** Marks all unread notifications owned by `(gymId, recipientUserId)` read; returns updated count. */
  async markAllUnreadRead(manager: EntityManager, gymId: string, recipientUserId: string): Promise<number> {
    const raw: unknown = await manager.query(
      `UPDATE "notifications"
       SET "read_at" = now(), "updated_at" = now()
       WHERE "gym_id" = $1::uuid AND "recipient_user_id" = $2::uuid AND "read_at" IS NULL AND "deleted_at" IS NULL
       RETURNING "id"`,
      [gymId, recipientUserId],
    );
    return extractReturningRows<{ id: string }>(raw).length;
  }

  async recordEventAndAudit(manager: EntityManager, input: NotificationAuditEventInput): Promise<void> {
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
      entityType: NOTIFICATIONS_AUDIT_ENTITY,
      entityId: input.aggregateId,
      oldValue: input.oldValue as QueryDeepPartialEntity<Record<string, unknown>> | null,
      newValue: input.newValue as QueryDeepPartialEntity<Record<string, unknown>>,
      correlationId: input.correlationId,
      ipAddress: getCurrentRequestContext()?.client.ipAddress ?? null,
    };
    await manager.getRepository(AuditLogEntity).insert(audit);
  }
}
