// RESPONSIBILITY: Shared SQL column selection and transactional outbox/audit helpers for messaging-center (Rules 30, 50, 70).
// FLOW: Read/Write repositories -> parameterized helpers inside active TX.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import type {
  MessageAuditMeta,
  RawPlatformMessageRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';
import type { EntityManager } from 'typeorm';

/** PII-free SELECT fragment joining platform_gyms.gym_name (never selects recipient email/phone). */
export const MESSAGE_SELECT_WITH_TENANT_SQL = `
  SELECT
    m."id",
    m."gym_id",
    COALESCE(g."gym_name", 'Unknown Gym') AS "tenant_name",
    m."channel",
    m."subject",
    m."body",
    m."status",
    m."sent_at",
    m."scheduled_at",
    m."created_at"
  FROM "platform_messages" m
  LEFT JOIN "platform_gyms" g ON g."id" = m."gym_id"
`;

/**
 * Fetches one non-deleted message joined with its authoritative tenant name.
 * @param manager - Active EntityManager.
 * @param messageId - UUID of the message row.
 * @returns Joined message row or undefined.
 */
export async function fetchMessageWithTenant(
  manager: EntityManager,
  messageId: string,
): Promise<RawPlatformMessageRow | undefined> {
  const raw: unknown = await manager.query(
    `${MESSAGE_SELECT_WITH_TENANT_SQL} WHERE m."id" = $1 AND m."deleted_at" IS NULL LIMIT 1`,
    [messageId],
  );
  return extractReturningRows<RawPlatformMessageRow>(raw)[0];
}

/**
 * Writes durable transactional outbox event + immutable audit_logs entry inside active TX.
 * @param manager - Active transactional EntityManager.
 * @param input - Event name, message UUID, audit metadata, timestamp, and non-PII payload.
 */
export async function recordMessageEventAndAudit(
  manager: EntityManager,
  input: {
    eventName: string;
    messageId: string;
    gymId: string;
    meta: MessageAuditMeta;
    occurredAt: Date;
    payload: Record<string, unknown>;
  },
): Promise<void> {
  await manager.query(
    `INSERT INTO "events_outbox" (
       "event_id", "event_name", "event_version", "gym_id", "branch_id",
       "aggregate_id", "correlation_id", "occurred_at", "payload", "status", "attempts", "created_at"
     ) VALUES ($1, $2, 1, $3, NULL, $4, $5, $6, $7::jsonb, 'PENDING', 0, $6)`,
    [
      generateUuidV4(),
      input.eventName,
      input.gymId,
      input.messageId,
      input.meta.correlationId,
      input.occurredAt,
      JSON.stringify(input.payload),
    ],
  );
  await manager.query(
    `INSERT INTO "audit_logs" (
       "gym_id", "branch_id", "actor_id", "actor_role", "action",
       "entity_type", "entity_id", "old_value", "new_value", "correlation_id", "ip_address", "created_at"
     ) VALUES ($1, NULL, $2, $3, $4, 'platform_messages', $5, NULL, $6::jsonb, $7, $8, $9)`,
    [
      input.gymId,
      input.meta.actorId,
      UserRole.SUPERADMIN,
      input.eventName,
      input.messageId,
      JSON.stringify(input.payload),
      input.meta.correlationId,
      input.meta.ipAddress,
      input.occurredAt,
    ],
  );
}
