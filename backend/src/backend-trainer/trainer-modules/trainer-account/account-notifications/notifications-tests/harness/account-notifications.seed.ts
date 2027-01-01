// RESPONSIBILITY: Deterministic standalone seed helper for trainer account-notifications harness (Rules 0G-B, 101).
// FLOW: account-notifications.harness.ts -> seedTrainerAccountNotifications() -> TENANT_DB.notifications fixture rows.

import type { DataSource } from 'typeorm';

export const HARNESS_NOTIF_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_NOTIF_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_NOTIF_USER_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_NOTIF_ID_1 = '66666666-6666-4666-8666-666666666661';
export const HARNESS_NOTIF_ID_2 = '66666666-6666-4666-8666-666666666662';

/** Idempotently seeds two trainer-scoped TENANT_DB.notifications rows (zero duplicate DDL). */
export async function seedTrainerAccountNotifications(dataSource: DataSource): Promise<void> {
  await dataSource.query(
    `INSERT INTO "notifications" ("id", "gym_id", "branch_id", "recipient_user_id", "title", "body", "severity", "read_at")
     VALUES
       ($1::uuid, $3::uuid, $4::uuid, $5::uuid, 'PT Session Reminder', 'You have a PT session at 2:00 PM.', 'INFO', NULL),
       ($2::uuid, $3::uuid, $4::uuid, $5::uuid, 'Schedule Updated', 'Your weekly availability was updated.', 'WARNING', now())
     ON CONFLICT ("id") DO NOTHING`,
    [
      HARNESS_NOTIF_ID_1,
      HARNESS_NOTIF_ID_2,
      HARNESS_NOTIF_GYM_ID,
      HARNESS_NOTIF_BRANCH_ID,
      HARNESS_NOTIF_USER_ID,
    ],
  );
}
