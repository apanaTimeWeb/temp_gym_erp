// RESPONSIBILITY: Pure mapper converting raw TENANT_DB expense rows into Rule 109/118 ExpenseWire DTOs (Rules 17, 95, 109).
// FLOW: ReadRepository -> mapExpenseRowToWire() -> QueryService.

import { EXPENSES_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-constants/admin-finance-expenses.constants';
import {
  sanitizeExpenseReceiptUrl,
  toExpenseDateOnly,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-domain/admin-finance-expenses.domain';

import type {
  ExpenseWire,
  RawExpenseRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-types/admin-finance-expenses.types';

function toNonNegInt(raw: number | string | null | undefined): number {
  const n = Number(raw ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

/** Maps an expense SQL row into a sanitized canonical ExpenseWire DTO. */
export function mapExpenseRowToWire(row: RawExpenseRow): ExpenseWire {
  const amountMinor = toNonNegInt(row.amount_minor);
  const taxAmountMinor = toNonNegInt(row.tax_amount_minor);

  return {
    id: row.id,
    title: row.title,
    amount: amountMinor,
    amountMinor,
    taxAmount: taxAmountMinor,
    taxAmountMinor,
    currency: row.currency || EXPENSES_LIMITS.DEFAULT_CURRENCY,
    category: row.category.toUpperCase(),
    branchId: row.branch_id,
    branchName: row.branch_name,
    date: toExpenseDateOnly(row.expense_date),
    notes: row.notes,
    recordedBy: row.recorded_by_name ?? row.recorded_by_user_id ?? null,
    recordedByUserId: row.recorded_by_user_id,
    vendor: row.vendor,
    billNumber: row.bill_number,
    approvedBy: row.approved_by_user_id,
    receiptUrl: sanitizeExpenseReceiptUrl(row.receipt_url),
    paymentMode: row.payment_mode,
    status: row.status,
  };
}
