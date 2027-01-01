// RESPONSIBILITY: Repeat-safe Chart of Accounts seed helper and balanced double-entry journal helper for disposable-DB verification (Rule 119).
// FLOW: Disposable PG runner -> seedSystemLedgerAccounts() / postBalancedJournalFixture().

import type { EntityManager } from 'typeorm';

export interface BalancedJournalInput {
  readonly gymId: string;
  readonly branchId?: string | null;
  readonly journalId: string;
  readonly debitAccountId: string;
  readonly creditAccountId: string;
  readonly amountMinor: string;
  readonly currency: string;
  readonly entryType: string;
  readonly referenceType: string;
  readonly referenceId: string;
  readonly staffId?: string | null;
  readonly debitStaffId?: string | null;
  readonly creditStaffId?: string | null;
  readonly paymentMethod?: string | null;
  readonly narration?: string | null;
}

/** Idempotently seeds canonical system Chart of Accounts rows scoped to one gymId. */
export async function seedSystemLedgerAccounts(
  manager: EntityManager,
  gymId: string,
): Promise<Record<string, string>> {
  const catalog: Array<[string, string, 'ASSET' | 'LIABILITY' | 'REVENUE' | 'EXPENSE']> = [
    ['CASH_BANK', 'Cash and Bank Clearing', 'ASSET'],
    ['STAFF_PAYABLE', 'Staff Salaries Payable', 'LIABILITY'],
    ['STAFF_ADVANCE', 'Staff Salary Advances', 'ASSET'],
    ['SALARY_EXPENSE', 'Staff Salary Expense', 'EXPENSE'],
  ];
  const ids: Record<string, string> = {};
  for (const [code, name, accountType] of catalog) {
    await manager.query(
      `INSERT INTO "ledger_accounts" ("gym_id", "code", "name", "account_type", "is_system")
       VALUES ($1::uuid, $2, $3, $4::"ledger_account_type_enum", true)
       ON CONFLICT ("gym_id", "code") WHERE "deleted_at" IS NULL DO NOTHING`,
      [gymId, code, name, accountType],
    );
    const rows = (await manager.query(
      `SELECT "id" FROM "ledger_accounts" WHERE "gym_id" = $1::uuid AND "code" = $2 AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, code],
    )) as Array<{ id: string }>;
    ids[code] = String(rows[0]?.id ?? '');
  }
  return ids;
}

/** Inserts one balanced DEBIT/CREDIT journal pair atomically inside caller transaction. */
export async function postBalancedJournalFixture(
  manager: EntityManager,
  input: BalancedJournalInput,
): Promise<void> {
  const insertLeg = async (accountId: string, direction: 'DEBIT' | 'CREDIT', legStaffId: string | null): Promise<void> => {
    await manager.query(
      `INSERT INTO "ledger_entries" (
         "gym_id", "branch_id", "journal_id", "account_id", "direction", "amount_minor",
         "currency", "entry_type", "reference_type", "reference_id", "staff_id", "payment_method", "narration"
       )
       VALUES ($1::uuid, $2::uuid, $3::uuid, $4::uuid, $5::"ledger_entry_direction_enum", $6::bigint, $7, $8, $9, $10::uuid, $11::uuid, $12, $13)`,
      [
        input.gymId, input.branchId ?? null, input.journalId, accountId, direction, input.amountMinor,
        input.currency, input.entryType, input.referenceType, input.referenceId, legStaffId,
        input.paymentMethod ?? null, input.narration ?? null,
      ],
    );
  };
  await insertLeg(input.debitAccountId, 'DEBIT', input.debitStaffId ?? input.staffId ?? null);
  await insertLeg(input.creditAccountId, 'CREDIT', input.creditStaffId ?? null);
}
