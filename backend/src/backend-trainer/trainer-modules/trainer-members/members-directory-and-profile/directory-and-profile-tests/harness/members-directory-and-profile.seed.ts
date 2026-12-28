// RESPONSIBILITY: Deterministic standalone seed helper for trainer members directory & profile harness (Rules 0G-B, 101).
// FLOW: members-directory-and-profile.harness.ts -> seedTrainerMembersDirectory() -> TENANT_DB fixtures.

import type { DataSource } from 'typeorm';

export const HARNESS_MEM_GYM_ID = '11111111-1111-4111-8111-111111111111';
export const HARNESS_MEM_BRANCH_ID = '33333333-3333-4333-8333-333333333333';
export const HARNESS_MEM_USER_ID = '22222222-2222-4222-8222-222222222222';
export const HARNESS_MEM_STAFF_ID = '44444444-4444-4444-8444-444444444444';
export const HARNESS_MEM_MEMBER_ID = '77777777-7777-4777-8777-777777777771';
export const HARNESS_MEM_DIET_ID = '99999999-9999-4999-8999-999999999991';
export const HARNESS_MEM_WORKOUT_ID = '99999999-9999-4999-8999-999999999992';

/** Idempotently seeds minimal member row for isolated harness tests (zero duplicate DDL). */
export async function seedTrainerMembersDirectory(dataSource: DataSource): Promise<void> {
  await dataSource.query(
    `INSERT INTO "members" ("id", "gym_id", "branch_id", "member_code", "full_name", "phone", "status")
     VALUES ($1::uuid, $2::uuid, $3::uuid, 'MEM-001', 'Rohan Sharma', '+919876543210', 'ACTIVE'::members_status_enum)
     ON CONFLICT ("id") DO NOTHING`,
    [HARNESS_MEM_MEMBER_ID, HARNESS_MEM_GYM_ID, HARNESS_MEM_BRANCH_ID],
  );
}
