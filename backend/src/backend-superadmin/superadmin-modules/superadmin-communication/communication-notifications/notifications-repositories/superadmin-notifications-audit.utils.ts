// RESPONSIBILITY: Shared SQL projections and transactional outbox/audit helpers for communication-notifications (Rules 30, 50, 70, 111).
// FLOW: Read/Write repositories -> parameterized helpers strictly scoped by user_id inside active TX.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type { NotificationAuditMeta } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';
import type { EntityManager } from 'typeorm';

/** PII-free SELECT columns for MASTER_DB.platform_notifications (never exposes user_id to wire). */
export const NOTIFICATION_SELECT_COLUMNS_SQL = `
  "id",
  "title",
  "body",
  "type",
  "read_at",
  "created_at"
`;

/**
 * Records durable transactional outbox event + immutable audit_logs entry inside active TX (gym_id = NULL for platform inbox).
 * @param manager - Active transactional EntityManager.
 * @param input - Event metadata and non-PII payload (never includes raw notification title/body).
 */
export async function recordNotificationEventAndAudit(
  manager: EntityManager,
  input: {
    eventName: string;
    aggregateId: string;
    entityId: string;
    meta: NotificationAuditMeta;
    occurredAt: Date;
    oldValue: Record<string, unknown> | null;
    newValue: Record<string, unknown>;
  },
): Promise<void> {
  await manager.query(
    `INSERT INTO "events_outbox" (
       "event_id", "event_name", "event_version", "gym_id", "branch_id",
       "aggregate_id", "correlation_id", "occurred_at", "payload", "status", "attempts", "created_at"
     ) VALUES ($1, $2, 1, NULL, NULL, $3, $4, $5, $6::jsonb, 'PENDING', 0, $5)`,
    [
      generateUuidV4(),
      input.eventName,
      input.aggregateId,
      input.meta.correlationId,
      input.occurredAt,
      JSON.stringify(input.newValue),
    ],
  );
  await manager.query(
    `INSERT INTO "audit_logs" (
       "gym_id", "branch_id", "actor_id", "actor_role", "action",
       "entity_type", "entity_id", "old_value", "new_value", "correlation_id", "ip_address", "created_at"
     ) VALUES (NULL, NULL, $1, $2, $3, 'platform_notifications', $4, $5::jsonb, $6::jsonb, $7, $8, $9)`,
    [
      input.meta.actorId,
      UserRole.SUPERADMIN,
      input.eventName,
      input.entityId,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      JSON.stringify(input.newValue),
      input.meta.correlationId,
      input.meta.ipAddress,
      input.occurredAt,
    ],
  );
}
