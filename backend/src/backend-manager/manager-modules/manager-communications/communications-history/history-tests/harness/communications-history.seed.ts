// RESPONSIBILITY: Read-only verification seed note (communications-history owns ZERO tables — Rule 39A).
// FLOW: Standalone harness -> delegates campaign fixture creation to manager_campaigns owner migrations/seeds.

import { HISTORY_SEED_IDS } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-tests/fixtures/manager-communications-history-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Confirms read-only access against TENANT_DB.manager_campaigns without writing rows. */
export async function countSeededHistoryCampaigns(manager: EntityManager): Promise<number> {
  const rows: unknown = await manager.query(
    `SELECT COUNT(*)::int AS "total"
     FROM "manager_campaigns"
     WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
    [HISTORY_SEED_IDS.GYM_ID, HISTORY_SEED_IDS.BRANCH_ID],
  );
  return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
}
