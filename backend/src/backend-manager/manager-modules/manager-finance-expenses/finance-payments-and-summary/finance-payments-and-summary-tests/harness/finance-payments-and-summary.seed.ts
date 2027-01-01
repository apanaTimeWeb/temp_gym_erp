// RESPONSIBILITY: Read-only verification seed helper (finance-payments-and-summary owns ZERO tables — Rule 39A).
// FLOW: Standalone harness -> reads branch-scoped payment count in TENANT_DB without writing.

import { FINANCE_PAYMENTS_SEED_IDS } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-tests/fixtures/manager-finance-payments-and-summary-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Reads active payment count in seeded scope without modifying database rows. */
export async function countSeededFinancePayments(manager: EntityManager): Promise<number> {
  const rows: unknown = await manager.query(
    `SELECT COUNT(*)::int AS "total" FROM "payments"
     WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
    [FINANCE_PAYMENTS_SEED_IDS.GYM_ID, FINANCE_PAYMENTS_SEED_IDS.BRANCH_ID],
  );
  return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
}
