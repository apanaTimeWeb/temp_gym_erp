// RESPONSIBILITY: Pure mappers converting TENANT_DB rows to FE Payment, Defaulter, and CSV formats (Rules 89, 95, 109).
// FLOW: Repositories -> mapPaymentRowToWire / mapDefaulterRowToWire / buildPaymentsCsvDataUrl -> API response.

import {
  computeDaysOverdue,
  mapDbMethodToFe,
  mapDbStatusToFe,
  sanitizeCsvCell,
  toSafeInt,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-domain/manager-finance-payments-and-summary.domain';

import type {
  FinanceDefaulterWireData,
  FinancePaymentWireData,
  RawFinanceDefaulterRow,
  RawFinancePaymentRow,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-types/manager-finance-payments-and-summary.types';

function toIsoString(val: Date | string): string {
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function toDateOnly(val: Date | string): string {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? '' : val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

/** Maps joined payment row to FE Payment contract (integer minor units, zero floats). */
export function mapPaymentRowToWire(row: RawFinancePaymentRow): FinancePaymentWireData {
  const amount = toSafeInt(row.amount_minor);
  const gstAmount = toSafeInt(row.gst_amount_minor);
  const discountAmount = toSafeInt(row.discount_minor);

  return {
    id: row.id,
    memberId: row.member_id ?? '',
    amount,
    method: mapDbMethodToFe(row.method),
    status: mapDbStatusToFe(row.status),
    ...(row.notes ? { notes: row.notes } : {}),
    invoiceNumber: row.invoice_number ?? row.id,
    ...(row.receipt_number ? { receiptNumber: row.receipt_number } : {}),
    paidAt: toIsoString(row.paid_at ?? row.created_at),
    gstAmount,
    discountAmount,
    ...(row.coupon_code ? { couponCode: row.coupon_code } : {}),
    taxableAmount: Math.max(0, amount - gstAmount),
    ...(row.member_name
      ? {
          member: {
            name: row.member_name,
            email: row.member_email ?? '',
            phone: row.member_phone ?? '',
            ...(row.plan_name ? { plan: { name: row.plan_name } } : {}),
          },
        }
      : {}),
  };
}

/** Maps overdue member_subscriptions row to FE FinanceDefaulterRecord. */
export function mapDefaulterRowToWire(
  row: RawFinanceDefaulterRow,
  todayDate: string,
): FinanceDefaulterWireData {
  const dueDate = toDateOnly(row.end_date);
  return {
    id: row.id,
    memberId: row.member_id,
    memberName: row.member_name,
    memberPhone: row.member_phone,
    planName: row.plan_name,
    dueAmount: Math.max(0, toSafeInt(row.due_minor)),
    dueDate,
    daysOverdue: computeDaysOverdue(dueDate, todayDate),
  };
}

/** Builds RFC-4180 formula-safe CSV data URL with human major-unit INR column (Rule 109). */
export function buildPaymentsCsvDataUrl(payments: FinancePaymentWireData[]): string {
  const header = ['Invoice No', 'Member', 'Plan', 'Amount (INR)', 'Method', 'Status', 'Paid At'];
  const lines = [
    header.map(sanitizeCsvCell).join(','),
    ...payments.map((p) =>
      [
        p.invoiceNumber,
        p.member?.name ?? '',
        p.member?.plan?.name ?? '',
        (p.amount / 100).toFixed(2),
        p.method,
        p.status,
        p.paidAt,
      ]
        .map(sanitizeCsvCell)
        .join(','),
    ),
  ];
  return `data:text/csv;charset=utf-8,${encodeURIComponent(lines.join('\n'))}`;
}
