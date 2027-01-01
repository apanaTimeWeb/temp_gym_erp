// RESPONSIBILITY: Read-only verification seed helper (reports-overview owns ZERO tables — Rule 39A).
// FLOW: Standalone harness -> checks branch-scoped members count in TENANT_DB without writing.

import { REPORTS_OVERVIEW_SEED_IDS } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-tests/fixtures/manager-reports-overview-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Reads active member count in seeded scope without modifying database rows. */
export async function countSeededReportsMembers(manager: EntityManager): Promise<number> {
  const rows: unknown = await manager.query(
    `SELECT COUNT(*)::int AS "total" FROM "members"
     WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
    [REPORTS_OVERVIEW_SEED_IDS.GYM_ID, REPORTS_OVERVIEW_SEED_IDS.BRANCH_ID],
  );
  return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
}
