// RESPONSIBILITY: Internal raw PG row types and Rule 109/118 wire contracts for finance-expenses.
// FLOW: ReadRepository -> RawExpenseRow & ExpenseCurrencyTotalRow -> Mapper -> ExpenseWire -> Service/Controller.

import type {
  ExpensePaymentMode,
  ExpenseStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-repositories/expense.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Public expense wire contract aligned with FE `expenseSchema` + Rule 109/118 metadata. */
export interface ExpenseWire {
  readonly id: string;
  readonly title: string;
  readonly amount: number;
  readonly amountMinor: number;
  readonly taxAmount: number;
  readonly taxAmountMinor: number;
  readonly currency: string;
  readonly category: string;
  readonly branchId: string;
  readonly branchName: string | null;
  readonly date: string;
  readonly notes: string | null;
  readonly recordedBy: string | null;
  readonly recordedByUserId: string | null;
  readonly vendor: string | null;
  readonly billNumber: string | null;
  readonly approvedBy: string | null;
  readonly receiptUrl: string | null;
  readonly paymentMode: ExpensePaymentMode | null;
  readonly status: ExpenseStatus;
}

/** Envelope data shape matching FE `expensesListResponseSchema` + mixed-currency & Rule 118 metadata. */
export interface ExpensesListData {
  readonly expenses: ExpenseWire[];
  readonly total: number;
  readonly totalAmount: number;
  readonly totalAmountMinor: string;
  readonly approvedTotalAmountMinor: string;
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
}

export interface ExpensesListResult {
  readonly data: ExpensesListData;
  readonly meta: PaginationMeta;
  readonly message: string;
}

/** Raw PostgreSQL row joined read-only with `branches`. */
export interface RawExpenseRow {
  readonly id: string;
  readonly branch_id: string;
  readonly branch_name: string | null;
  readonly category: string;
  readonly title: string;
  readonly amount_minor: number;
  readonly tax_amount_minor: number;
  readonly currency: string;
  readonly expense_date: Date | string;
  readonly status: ExpenseStatus;
  readonly approved_by_user_id: string | null;
  readonly recorded_by_user_id: string | null;
  readonly recorded_by_name: string | null;
  readonly payment_mode: ExpensePaymentMode | null;
  readonly vendor: string | null;
  readonly bill_number: string | null;
  readonly receipt_url: string | null;
  readonly notes: string | null;
}

/** Per-currency BIGINT aggregate row keeping mixed-currency math exact (Rules 109 & 118). */
export interface ExpenseCurrencyTotalRow {
  readonly currency: string;
  readonly total_minor: string;
  readonly approved_minor: string;
}
