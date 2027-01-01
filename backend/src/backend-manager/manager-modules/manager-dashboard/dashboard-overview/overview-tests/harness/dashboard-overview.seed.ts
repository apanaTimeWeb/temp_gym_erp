// RESPONSIBILITY: Read-only verification seed helper (dashboard-overview owns ZERO tables — Rule 39A).
// FLOW: Standalone harness -> verifies branch-scoped read access against TENANT_DB.members without writing rows.

import { DASHBOARD_OVERVIEW_SEED_IDS } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-tests/fixtures/manager-dashboard-overview-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Reads active member count in seeded scope without modifying any table. */
export async function countSeededOverviewMembers(manager: EntityManager): Promise<number> {
  const rows: unknown = await manager.query(
    `SELECT COUNT(*)::int AS "total" FROM "members"
     WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
    [DASHBOARD_OVERVIEW_SEED_IDS.GYM_ID, DASHBOARD_OVERVIEW_SEED_IDS.BRANCH_ID],
  );
  return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
}
