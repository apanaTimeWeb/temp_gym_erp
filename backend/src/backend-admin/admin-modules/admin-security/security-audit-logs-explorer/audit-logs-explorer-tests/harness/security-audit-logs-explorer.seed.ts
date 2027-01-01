// RESPONSIBILITY: Repeat-safe disposable MASTER_DB fixture seed for security-audit-logs-explorer verification (Rule 113).
// FLOW: Disposable PG verification script -> seedAuditLogsFixture(db, ids) -> ON CONFLICT DO NOTHING.

import type { EntityManager, QueryRunner } from 'typeorm';

export interface AuditLogsSeedIds {
  readonly gymAId: string;
  readonly gymBId: string;
  readonly branchAId: string;
  readonly actor1Id: string;
  readonly actor2Id: string;
  readonly logHighId: string;
  readonly logLowId: string;
  readonly logOtherGymId: string;
  readonly logPlatformNullId: string;
}

/** Inserts idempotent gymA HIGH/LOW logs (with secrets to prove redaction), gymB log, and NULL-gym platform log (both hidden). */
export async function seedAuditLogsFixture(
  db: QueryRunner | EntityManager,
  ids: AuditLogsSeedIds,
): Promise<void> {
  await db.query(
    `INSERT INTO "audit_logs" ("id", "gym_id", "branch_id", "actor_id", "actor_role", "action", "entity_type", "entity_id", "old_value", "new_value", "ip_address", "created_at")
     VALUES
       ($3::uuid, $1::uuid, $4::uuid, $5::text, 'ADMIN', 'PERMISSIONS.STAFF.OVERRIDE_UPDATED', 'staff', 'staff-101',
        '{"enabled":true,"passwordHash":"secret123"}'::jsonb,
        '{"enabled":false,"nested":{"apiKey":"tok_live_999","note":"ok"}}'::jsonb,
        '10.0.0.1', NOW()),
       ($6::uuid, $1::uuid, $4::uuid, $7::text, 'ADMIN', 'BRANCH.VIEWED', 'branch', 'br-101', NULL, '{"label":"Main"}'::jsonb, '10.0.0.2', (NOW() - interval '2 days')),
       ($8::uuid, $2::uuid, NULL, $5::text, 'ADMIN', 'PAYMENT.DELETED', 'payment', 'pay-b', NULL, NULL, '10.0.0.3', NOW()),
       ($9::uuid, NULL, NULL, 'superadmin-1', 'SUPERADMIN', 'PLATFORM.TENANT.SUSPENDED', 'gym', 'gym-x', NULL, NULL, '10.0.0.4', NOW())
     ON CONFLICT ("id") DO NOTHING`,
    [ids.gymAId, ids.gymBId, ids.logHighId, ids.branchAId, ids.actor1Id, ids.logLowId, ids.actor2Id, ids.logOtherGymId, ids.logPlatformNullId],
  );
}
