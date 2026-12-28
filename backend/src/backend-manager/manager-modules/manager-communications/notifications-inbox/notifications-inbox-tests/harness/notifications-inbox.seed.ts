// RESPONSIBILITY: Idempotent local test seed helper for TENANT_DB.notifications (owner: admin-communication; Rule 39A).
// FLOW: Standalone harness / local QA -> idempotent INSERT ON CONFLICT DO NOTHING into TENANT_DB.notifications.

import { NOTIFS_INBOX_SEED_IDS } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-tests/fixtures/manager-notifications-inbox-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Inserts one deterministic idempotent manager inbox notification for local test runs. */
export async function seedManagerNotificationSample(manager: EntityManager): Promise<void> {
  await manager.query(
    `INSERT INTO "notifications" (
      "id", "gym_id", "branch_id", "recipient_user_id", "title", "body", "severity", "read_at"
    ) VALUES (
      $1::uuid, $2::uuid, $3::uuid, $4::uuid,
      'Backup Warning', 'Daily sync completed with 1 retry.', 'CRITICAL', NULL
    ) ON CONFLICT ("id") DO NOTHING`,
    [
      NOTIFS_INBOX_SEED_IDS.NOTIF_ID,
      NOTIFS_INBOX_SEED_IDS.GYM_ID,
      NOTIFS_INBOX_SEED_IDS.BRANCH_ID,
      NOTIFS_INBOX_SEED_IDS.ACTOR_ID,
    ],
  );
}
