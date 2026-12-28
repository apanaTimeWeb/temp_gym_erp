// RESPONSIBILITY: Read-only verification seed helper (members-directory owns ZERO tables — Rule 39A).
// FLOW: Standalone harness -> checks branch-scoped member count in TENANT_DB without writing.

import { MEMBERS_DIR_SEED_IDS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-tests/fixtures/manager-members-directory-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Reads active member count in seeded scope without modifying database rows. */
export async function countSeededDirectoryMembers(manager: EntityManager): Promise<number> {
  const rows: unknown = await manager.query(
    `SELECT COUNT(*)::int AS "total" FROM "members"
     WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
    [MEMBERS_DIR_SEED_IDS.GYM_ID, MEMBERS_DIR_SEED_IDS.BRANCH_ID],
  );
  return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
}
