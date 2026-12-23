// RESPONSIBILITY: Transactional write repository enforcing cross-user 404 isolation, FOR UPDATE locks, and atomic outbox/audit writes (Rules 30, 50, 92, 111).
// FLOW: OrchestratorService -> UnitOfWork EntityManager -> MASTER_DB.platform_notifications + events_outbox + audit_logs.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import {
  SUPERADMIN_NOTIFICATIONS_EVENTS,
  SUPERADMIN_NOTIFICATIONS_LIMITS,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-constants/superadmin-notifications.constants';
import { SuperadminNotificationNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-exceptions/superadmin-notifications.exceptions';
import {
  NOTIFICATION_SELECT_COLUMNS_SQL,
  recordNotificationEventAndAudit,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-audit.utils';

import type {
  MarkAllNotificationsReadResult,
  NotificationAuditMeta,
  RawPlatformNotificationRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';
import type { EntityManager } from 'typeorm';

interface UpdatedIdRow {
  id: string;
}

/** Write repository owning read-state transitions scoped strictly to authenticated actorId. */
@Injectable()
export class SuperadminNotificationsWriteRepository {
  /**
   * Marks one notification read for actorId; throws 404 if missing, soft-deleted, or owned by another user.
   * @param manager - Active transactional EntityManager.
   * @param notificationId - Target notification UUID.
   * @param meta - Authenticated actor and correlation metadata.
   * @returns Updated (or already-read) raw notification row.
   * @throws SuperadminNotificationNotFoundException when row is absent or owned by a different user.
   */
  async markRead(
    manager: EntityManager,
    notificationId: string,
    meta: NotificationAuditMeta,
  ): Promise<RawPlatformNotificationRow> {
    const lockedRaw: unknown = await manager.query(
      `SELECT ${NOTIFICATION_SELECT_COLUMNS_SQL}
         FROM "platform_notifications"
        WHERE "id" = $1 AND "user_id" = $2 AND "deleted_at" IS NULL
        FOR UPDATE`,
      [notificationId, meta.actorId],
    );
    const existing = extractReturningRows<RawPlatformNotificationRow>(lockedRaw)[0];
    if (!existing) throw new SuperadminNotificationNotFoundException();
    if (existing.read_at !== null) return existing;

    const now = new Date();
    const updatedRaw: unknown = await manager.query(
      `UPDATE "platform_notifications"
          SET "read_at" = $3, "updated_at" = $3
        WHERE "id" = $1 AND "user_id" = $2 AND "deleted_at" IS NULL
        RETURNING ${NOTIFICATION_SELECT_COLUMNS_SQL}`,
      [notificationId, meta.actorId, now],
    );
    const updated = extractReturningRows<RawPlatformNotificationRow>(updatedRaw)[0];
    if (!updated) throw new SuperadminNotificationNotFoundException();

    await recordNotificationEventAndAudit(manager, {
      eventName: SUPERADMIN_NOTIFICATIONS_EVENTS.READ,
      aggregateId: notificationId,
      entityId: notificationId,
      meta,
      occurredAt: now,
      oldValue: { read: false },
      newValue: { notificationId, type: updated.type, read: true, readAt: now.toISOString() },
    });
    return updated;
  }

  /**
   * Marks all unread non-deleted notifications owned by actorId as read atomically.
   * @param manager - Active transactional EntityManager.
   * @param meta - Authenticated actor and correlation metadata.
   * @returns Count of newly marked rows plus bounded refreshed inbox rows for actorId.
   */
  async markAllRead(
    manager: EntityManager,
    meta: NotificationAuditMeta,
  ): Promise<MarkAllNotificationsReadResult> {
    const now = new Date();
    const updatedIdsRaw: unknown = await manager.query(
      `UPDATE "platform_notifications"
          SET "read_at" = $2, "updated_at" = $2
        WHERE "user_id" = $1 AND "deleted_at" IS NULL AND "read_at" IS NULL
        RETURNING "id"`,
      [meta.actorId, now],
    );
    const updatedIds = extractReturningRows<UpdatedIdRow>(updatedIdsRaw).map((r) => r.id);

    if (updatedIds.length > 0) {
      await recordNotificationEventAndAudit(manager, {
        eventName: SUPERADMIN_NOTIFICATIONS_EVENTS.READ_ALL,
        aggregateId: meta.actorId,
        entityId: meta.actorId,
        meta,
        occurredAt: now,
        oldValue: { unreadCount: updatedIds.length },
        newValue: {
          updatedCount: updatedIds.length,
          notificationIds: updatedIds.slice(
            0,
            SUPERADMIN_NOTIFICATIONS_LIMITS.MAX_READ_ALL_RESPONSE_LIMIT,
          ),
          readAt: now.toISOString(),
        },
      });
    }

    const listRaw: unknown = await manager.query(
      `SELECT ${NOTIFICATION_SELECT_COLUMNS_SQL}
         FROM "platform_notifications"
        WHERE "user_id" = $1 AND "deleted_at" IS NULL
        ORDER BY "created_at" DESC, "id" DESC
        LIMIT $2`,
      [meta.actorId, SUPERADMIN_NOTIFICATIONS_LIMITS.MAX_READ_ALL_RESPONSE_LIMIT],
    );
    return {
      updatedCount: updatedIds.length,
      rows: extractReturningRows<RawPlatformNotificationRow>(listRaw),
    };
  }
}
