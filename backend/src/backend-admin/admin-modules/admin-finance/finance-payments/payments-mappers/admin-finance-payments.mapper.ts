// RESPONSIBILITY: Pure PII-masked mapper converting raw TENANT_DB payment rows into Rule 109 PaymentWire DTOs (Rules 35, 109).
// FLOW: ReadRepository -> mapPaymentRowToWire() -> QueryService.

import { PAYMENTS_LIMITS } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants';
import {
  bpsToPercent,
  maskPaymentEmail,
  maskPaymentPhone,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-domain/admin-finance-payments.domain';
import { PaymentStatus } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/payment.entity';

import type {
  PaymentWire,
  RawPaymentRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types';

function toNonNegInt(raw: number | string | null | undefined): number {
  const n = Number(raw ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

function toIsoOrNull(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  const d = val instanceof Date ? val : new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Maps a payment SQL row into a PII-masked Rule 109 PaymentWire DTO. */
export function mapPaymentRowToWire(row: RawPaymentRow): PaymentWire {
  const amountMinor = toNonNegInt(row.amount_minor);
  const feeMinor = toNonNegInt(row.fee_minor);
  const gstAmountMinor = toNonNegInt(row.gst_amount_minor);
  const discountMinor = toNonNegInt(row.discount_minor);
  const taxRateBps = toNonNegInt(row.tax_rate_bps);
  const isRefund = row.status === PaymentStatus.REFUNDED || row.status === PaymentStatus.REVERSED;
  const member = row.member_name
    ? {
        name: row.member_name,
        email: maskPaymentEmail(row.member_email),
        phone: maskPaymentPhone(row.member_phone),
        ...(row.plan_name ? { plan: { name: row.plan_name } } : {}),
      }
    : undefined;

  return {
    id: row.id,
    memberId: row.member_id,
    branchId: row.branch_id,
    amount: amountMinor,
    amountMinor,
    feeMinor,
    gstAmount: gstAmountMinor,
    gstAmountMinor,
    taxRateBps,
    taxRate: bpsToPercent(taxRateBps),
    discountApplied: discountMinor,
    discountMinor,
    currency: row.currency || PAYMENTS_LIMITS.DEFAULT_CURRENCY,
    method: row.method,
    paymentMode: row.method,
    type: isRefund ? 'REFUND' : 'PAYMENT',
    status: row.status,
    invoiceNo: row.invoice_number ?? row.reference_code ?? `PAY-${row.id.slice(0, 8).toUpperCase()}`,
    invoiceNumber: row.invoice_number,
    receiptNumber: row.receipt_number,
    couponCode: row.coupon_code,
    hsnCode: row.hsn_code,
    notes: row.notes,
    paidAt: toIsoOrNull(row.paid_at) ?? toIsoOrNull(row.created_at),
    refundReason: row.refund_reason,
    reversalJournalId: row.reversal_journal_id,
    ...(member ? { member } : {}),
  };
}
