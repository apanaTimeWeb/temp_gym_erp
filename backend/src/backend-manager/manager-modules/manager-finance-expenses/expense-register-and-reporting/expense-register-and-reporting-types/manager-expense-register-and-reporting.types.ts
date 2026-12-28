// RESPONSIBILITY: TypeScript contracts for raw DB rows, filter inputs, and FE wire DTO shapes.
// FLOW: Repositories -> Raw rows -> Domain -> Mapper -> Wire response.

import type { ManagerExpenseFePaymentMode } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Authoritative DB enum labels in TENANT_DB.expenses_status_enum. */
export type DbExpenseStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';

/** Authoritative DB CHECK labels in CHK_expenses_pay_mode. */
export type DbExpensePaymentMode =
  | 'CASH'
  | 'UPI'
  | 'CARD'
  | 'BANK_TRANSFER'
  | 'CHEQUE'
  | 'ONLINE_GATEWAY';

/** Wire status enum matching FE EXPENSE_STATUS_VALUES. */
export type WireExpenseStatus = 'PAID' | 'PENDING';

/** Raw row projected from TENANT_DB.expenses (strictly verified migration columns). */
export interface RawManagerExpenseRow {
  id: string;
  title: string;
  category: string;
  amount_minor: number | string;
  tax_amount_minor: number | string;
  currency: string;
  expense_date: string | Date;
  status: DbExpenseStatus;
  bill_number: string | null;
  notes: string | null;
  receipt_url: string | null;
  vendor: string | null;
  payment_mode: DbExpensePaymentMode | null;
  approved_by_user_id: string | null;
  created_at: Date | string;
  updated_at: Date | string;
}

/** Raw aggregate row for GET /api/v1/manager/expenses/stats. */
export interface RawManagerExpenseStatsRow {
  total_amount_minor: string | number;
  paid_amount_minor: string | number;
  pending_amount_minor: string | number;
  this_month_amount_minor: string | number;
}

/** Public wire shape matching FE Expense interface 1:1 (optional nulls omitted for Zod parity). */
export interface ManagerExpenseWireData {
  id: string;
  title: string;
  category: string;
  amount: number;
  date: string;
  status: WireExpenseStatus;
  referenceNo?: string;
  notes?: string;
  receiptUrl?: string;
  createdAt: string;
  updatedAt?: string;
  vendorName?: string;
  paymentMode?: ManagerExpenseFePaymentMode;
  approvedBy?: string;
  isRecurring: boolean;
  taxAmount?: number;
}

/** Public wire payload for GET /api/v1/manager/expenses. */
export interface ManagerExpenseListWireData {
  expenses: ManagerExpenseWireData[];
  total: number;
  page: number;
  limit: number;
}

/** Public wire payload for GET /api/v1/manager/expenses/stats (integer minor units). */
export interface ManagerExpenseStatsWireData {
  totalAmount: number;
  paidAmount: number;
  pendingAmount: number;
  thisMonthAmount: number;
}

/** Shared filter criteria passed to read repository list & stats queries. */
export interface ExpenseListFilterCriteria {
  gymId: string;
  branchId: string;
  status?: WireExpenseStatus;
  category?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
  page: number;
  limit: number;
}

/** Standard envelope returned by command controller for replay header parity. */
export interface ExpenseCommandEnvelope<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Result returned by orchestrator distinguishing fresh execution vs idempotency replay. */
export interface ExpenseCommandResult<T> {
  replayed: boolean;
  statusCode: number;
  body: ExpenseCommandEnvelope<T>;
}

/** List endpoint envelope carrying PaginationMeta alongside data. */
export interface ExpenseListQueryResult {
  data: ManagerExpenseListWireData;
  meta: PaginationMeta;
}

/** Stored non-secret metadata in TENANT_DB.idempotency_keys. */
export interface StoredExpenseIdempotencyMeta extends Record<string, unknown> {
  expenseId: string;
}
