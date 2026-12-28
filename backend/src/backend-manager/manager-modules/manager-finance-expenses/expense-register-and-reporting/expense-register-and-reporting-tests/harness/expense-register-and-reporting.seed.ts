// RESPONSIBILITY: Read-only verification seed helper (expense-register-and-reporting owns ZERO tables — Rule 39A).
// FLOW: Standalone harness -> checks branch-scoped rows in TENANT_DB.expenses without writing.

import { EXPENSE_REGISTER_SEED_IDS } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-tests/fixtures/manager-expense-register-and-reporting-mock-scenarios';

import type { EntityManager } from 'typeorm';

/** Reads active expense count in seeded scope without modifying any table. */
export async function countSeededExpenses(manager: EntityManager): Promise<number> {
  const rows: unknown = await manager.query(
    `SELECT COUNT(*)::int AS "total" FROM "expenses"
     WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
    [EXPENSE_REGISTER_SEED_IDS.GYM_ID, EXPENSE_REGISTER_SEED_IDS.BRANCH_ID],
  );
  return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
}
