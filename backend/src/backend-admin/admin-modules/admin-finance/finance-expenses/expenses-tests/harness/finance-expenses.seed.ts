// RESPONSIBILITY: Repeat-safe test/disposable-PG seed helper for TENANT_DB.expenses (Rules 109, 118).
// FLOW: Disposable PG verifier -> seedExpenseFixture().

import {
  ExpensePaymentMode,
  ExpenseStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-repositories/expense.entity';

import type { EntityManager } from 'typeorm';

export interface SeedExpenseInput {
  readonly id: string;
  readonly gymId: string;
  readonly branchId: string;
  readonly category: string;
  readonly title: string;
  readonly amountMinor: number;
  readonly taxAmountMinor?: number;
  readonly currency?: string;
  readonly expenseDate: string;
  readonly status?: ExpenseStatus;
  readonly approvedByUserId?: string | null;
  readonly recordedByUserId?: string | null;
  readonly recordedByName?: string | null;
  readonly paymentMode?: ExpensePaymentMode | null;
  readonly vendor?: string | null;
  readonly billNumber?: string | null;
  readonly receiptUrl?: string | null;
  readonly notes?: string | null;
}

/** Inserts or keeps existing expense row idempotently by primary key `id`. */
export async function seedExpenseFixture(manager: EntityManager, input: SeedExpenseInput): Promise<string> {
  await manager.query(
    `INSERT INTO "expenses" (
       "id","gym_id","branch_id","category","title","amount_minor","tax_amount_minor",
       "currency","expense_date","status","approved_by_user_id","recorded_by_user_id",
       "recorded_by_name","payment_mode","vendor","bill_number","receipt_url","notes"
     ) VALUES (
       $1::uuid,$2::uuid,$3::uuid,$4,$5,$6::int,$7::int,
       $8,$9::date,$10::"expenses_status_enum",$11::uuid,$12::uuid,
       $13,$14,$15,$16,$17,$18
     ) ON CONFLICT ("id") DO NOTHING`,
    [
      input.id, input.gymId, input.branchId, input.category, input.title, input.amountMinor,
      input.taxAmountMinor ?? 0, input.currency ?? 'INR', input.expenseDate,
      input.status ?? ExpenseStatus.DRAFT, input.approvedByUserId ?? null,
      input.recordedByUserId ?? null, input.recordedByName ?? null,
      input.paymentMode ?? null, input.vendor ?? null, input.billNumber ?? null,
      input.receiptUrl ?? null, input.notes ?? null,
    ],
  );
  return input.id;
}
