// RESPONSIBILITY: Internal raw PG row types and PII-masked Rule 109 wire contracts for finance-payments.
// FLOW: ReadRepository -> RawPaymentRow -> Mapper -> PaymentWire -> Service/Controller.

import type {
  PaymentMethod,
  PaymentStatus,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-repositories/payment.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

/** Public masked payment record wire contract (Rule 35 + Rule 109). */
export interface PaymentWire {
  readonly id: string;
  readonly memberId: string | null;
  readonly branchId: string;
  readonly amount: number;
  readonly amountMinor: number;
  readonly feeMinor: number;
  readonly gstAmount: number;
  readonly gstAmountMinor: number;
  readonly taxRateBps: number;
  readonly taxRate: number;
  readonly discountApplied: number;
  readonly discountMinor: number;
  readonly currency: string;
  readonly method: PaymentMethod;
  readonly paymentMode: PaymentMethod;
  readonly type: 'PAYMENT' | 'REFUND';
  readonly status: PaymentStatus;
  readonly invoiceNo: string;
  readonly invoiceNumber: string | null;
  readonly receiptNumber: string | null;
  readonly couponCode: string | null;
  readonly hsnCode: string | null;
  readonly notes: string | null;
  readonly paidAt: string | null;
  readonly refundReason: string | null;
  readonly reversalJournalId: string | null;
  readonly member?: {
    readonly name: string;
    readonly email: string | null;
    readonly phone: string;
    readonly plan?: { readonly name: string };
  };
}

/** Envelope data shape matching FE `paymentsListResponseSchema`. */
export interface PaymentsListData {
  readonly payments: PaymentWire[];
  readonly total: number;
}

export interface PaymentsListResult {
  readonly data: PaymentsListData;
  readonly meta: PaginationMeta;
  readonly message: string;
}

/** Raw PostgreSQL row joined read-only with members, plan, and latest refund. */
export interface RawPaymentRow {
  readonly id: string;
  readonly branch_id: string;
  readonly member_id: string | null;
  readonly amount_minor: number;
  readonly fee_minor: number;
  readonly gst_amount_minor: number;
  readonly tax_rate_bps: number;
  readonly discount_minor: number;
  readonly currency: string;
  readonly method: PaymentMethod;
  readonly status: PaymentStatus;
  readonly reference_code: string | null;
  readonly invoice_number: string | null;
  readonly receipt_number: string | null;
  readonly coupon_code: string | null;
  readonly hsn_code: string | null;
  readonly notes: string | null;
  readonly paid_at: Date | string | null;
  readonly created_at: Date | string;
  readonly member_name: string | null;
  readonly member_email: string | null;
  readonly member_phone: string | null;
  readonly plan_name: string | null;
  readonly refund_reason: string | null;
  readonly reversal_journal_id: string | null;
}
