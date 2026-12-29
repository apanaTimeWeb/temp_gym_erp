// RESPONSIBILITY: Pure mapper transforming TENANT_DB.expenses rows into FE wire shapes (Rules 89, 95, 109).
// FLOW: ReadRepository -> mapExpenseRowToWire / mapStatsRowToWire -> API response.

import {
  mapDbPaymentModeToWire,
  mapDbStatusToWire,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-domain/manager-expense-register-and-reporting.domain';

import type {
  ManagerExpenseStatsWireData,
  ManagerExpenseWireData,
  RawManagerExpenseRow,
  RawManagerExpenseStatsRow,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';

function toIsoString(val: Date | string): string {
  const date = val instanceof Date ? val : new Date(val);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function toDateOnlyString(val: Date | string): string {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? '' : val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

/** Projects a verified TENANT_DB.expenses row to FE Expense shape (omitting null optionals for Zod parity). */
export function mapExpenseRowToWire(row: RawManagerExpenseRow): ManagerExpenseWireData {
  const paymentMode = mapDbPaymentModeToWire(row.payment_mode);
  const taxMinor = Number(row.tax_amount_minor ?? 0);

  return {
    id: row.id,
    title: row.title,
    category: row.category,
    amount: Math.trunc(Number(row.amount_minor)),
    date: toDateOnlyString(row.expense_date),
    status: mapDbStatusToWire(row.status),
    ...(row.bill_number ? { referenceNo: row.bill_number } : {}),
    ...(row.notes ? { notes: row.notes } : {}),
    ...(row.receipt_url ? { receiptUrl: row.receipt_url } : {}),
    createdAt: toIsoString(row.created_at),
    ...(row.updated_at ? { updatedAt: toIsoString(row.updated_at) } : {}),
    ...(row.vendor ? { vendorName: row.vendor } : {}),
    ...(paymentMode ? { paymentMode } : {}),
    ...(row.approved_by_user_id ? { approvedBy: row.approved_by_user_id } : {}),
    isRecurring: false,
    ...(taxMinor > 0 ? { taxAmount: Math.trunc(taxMinor) } : {}),
  };
}

/** Projects SQL BIGINT aggregate strings to safe integer minor-unit stats. */
export function mapExpenseStatsRowToWire(row: RawManagerExpenseStatsRow | undefined): ManagerExpenseStatsWireData {
  return {
    totalAmount: Math.trunc(Number(row?.total_amount_minor ?? 0)),
    paidAmount: Math.trunc(Number(row?.paid_amount_minor ?? 0)),
    pendingAmount: Math.trunc(Number(row?.pending_amount_minor ?? 0)),
    thisMonthAmount: Math.trunc(Number(row?.this_month_amount_minor ?? 0)),
  };
}
