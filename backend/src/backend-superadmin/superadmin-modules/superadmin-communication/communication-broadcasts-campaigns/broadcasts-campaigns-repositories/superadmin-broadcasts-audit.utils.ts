// RESPONSIBILITY: Shared SQL column selection, active gym verification, and transactional outbox/audit writers (Rules 30, 50, 70).
// FLOW: Broadcast Read/Write/Delivery repositories -> parameterized helpers inside active TX.

import { UserRole } from '@/core/constants/auth.roles.constants';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';
import { generateUuidV4 } from '@/core/utils/uuid.utils';

import { SUPERADMIN_BROADCASTS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import { SuperadminBroadcastNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-exceptions/superadmin-broadcasts-campaigns.exceptions';

import type { RawBroadcastRow } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';
import type { EntityManager } from 'typeorm';

/** Non-fanout SELECT fragment joining pre-aggregated delivery counts and active gym count. */
export const BROADCAST_SELECT_WITH_COUNTS_SQL = `
  SELECT
    b."id",
    b."title",
    b."body",
    b."channel",
    b."status",
    b."audience",
    b."target_gym_ids",
    b."scheduled_at",
    b."sent_at",
    COALESCE(d."delivered_count", 0)::integer AS "delivered_count",
    COALESCE(d."failed_count", 0)::integer AS "failed_count",
    (SELECT COUNT(*)::integer FROM "platform_gyms" g WHERE g."deleted_at" IS NULL AND g."access_status" = 'ACTIVE') AS "active_gyms_count",
    b."created_at",
    b."updated_at"
  FROM "platform_broadcasts" b
  LEFT JOIN (
    SELECT
      "broadcast_id",
      COUNT(*) FILTER (WHERE "delivery_status" = 'DELIVERED')::integer AS "delivered_count",
      COUNT(*) FILTER (WHERE "delivery_status" = 'FAILED')::integer AS "failed_count"
    FROM "platform_broadcast_deliveries"
    WHERE "deleted_at" IS NULL
    GROUP BY "broadcast_id"
  ) d ON d."broadcast_id" = b."id"
`;

/** Fetches one non-deleted broadcast joined with delivery counts inside the supplied EntityManager. */
export async function fetchBroadcastWithCounts(
  manager: EntityManager,
  broadcastId: string,
): Promise<RawBroadcastRow | undefined> {
  const raw: unknown = await manager.query(
    `${BROADCAST_SELECT_WITH_COUNTS_SQL} WHERE b."id" = $1 AND b."deleted_at" IS NULL LIMIT 1`,
    [broadcastId],
  );
  return extractReturningRows<RawBroadcastRow>(raw)[0];
}

/** Verifies every requested target gym UUID exists and is not soft-deleted (read-only check on platform_gyms). */
export async function assertTargetGymsExist(
  manager: EntityManager,
  gymIds: string[],
): Promise<void> {
  if (gymIds.length === 0) return;
  const raw: unknown = await manager.query(
    `SELECT "id" FROM "platform_gyms" WHERE "id" = ANY($1::uuid[]) AND "deleted_at" IS NULL`,
    [gymIds],
  );
  const found = new Set(extractReturningRows<{ id: string }>(raw).map((r) => r.id));
  for (const id of gymIds) {
    if (!found.has(id)) {
      throw new SuperadminBroadcastNotFoundException(
        `Target gym not found: ${id}`,
        SUPERADMIN_BROADCASTS_ERROR_CODES.TARGET_GYM_NOT_FOUND,
      );
    }
  }
}

/** Writes durable transactional outbox event + immutable audit_logs entry inside active TX. */
export async function recordBroadcastEventAndAudit(
  manager: EntityManager,
  input: {
    eventName: string;
    broadcastId: string;
    actorId: string;
    correlationId: string;
    ipAddress: string | null;
    occurredAt: Date;
    payload: Record<string, unknown>;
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
      input.broadcastId,
      input.correlationId,
      input.occurredAt,
      JSON.stringify(input.payload),
    ],
  );
  await manager.query(
    `INSERT INTO "audit_logs" (
       "gym_id", "branch_id", "actor_id", "actor_role", "action",
       "entity_type", "entity_id", "old_value", "new_value", "correlation_id", "ip_address", "created_at"
     ) VALUES (NULL, NULL, $1, $2, $3, 'platform_broadcasts', $4, NULL, $5::jsonb, $6, $7, $8)`,
    [
      input.actorId,
      UserRole.SUPERADMIN,
      input.eventName,
      input.broadcastId,
      JSON.stringify(input.payload),
      input.correlationId,
      input.ipAddress,
      input.occurredAt,
    ],
  );
}
