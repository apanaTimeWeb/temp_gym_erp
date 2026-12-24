// RESPONSIBILITY: Internal MASTER_DB row types and canonical response types for billing-subscription-invoices (Rules 72, 109, 122).
// FLOW: ReadRepository -> Mapper -> QueryService -> QueryController.

import type { PaginationMeta } from '@/core/types/pagination.types';

export type SubscriptionInvoiceStatus = 'DRAFT' | 'ISSUED' | 'PAID' | 'OVERDUE' | 'FAILED' | 'VOID';
export type SubscriptionBillingCycle = 'MONTHLY' | 'ANNUAL';

export interface SubscriptionInvoiceRawRow {
  readonly id: string;
  readonly invoice_number: string;
  readonly issued_at: Date | string | null;
  readonly due_at: Date | string | null;
  readonly paid_at: Date | string | null;
  readonly created_at: Date | string;
  readonly subtotal_minor: string | number;
  readonly discount_minor: string | number;
  readonly tax_minor: string | number;
  readonly total_minor: string | number;
  readonly currency: string;
  readonly status: SubscriptionInvoiceStatus;
  readonly invoice_type: string;
  readonly plan_name: string | null;
  readonly billing_cycle: SubscriptionBillingCycle | null;
  readonly has_pdf: boolean;
  readonly notes: string | null;
}

export interface SubscriptionInvoiceView {
  readonly id: string;
  readonly invoiceNo: string;
  readonly date: string;
  readonly dueDate: string | null;
  readonly paidAt: string | null;
  readonly amount: number;
  readonly amountMinor: string;
  readonly subtotalMinor: string;
  readonly discountMinor: string;
  readonly taxMinor: string;
  readonly taxAmount: number;
  readonly currency: string;
  readonly status: SubscriptionInvoiceStatus;
  readonly invoiceType: string;
  readonly planName: string;
  readonly billingCycle: SubscriptionBillingCycle;
  readonly pdfUrl: string | null;
  readonly hasPdf: boolean;
  readonly notes: string | null;
}

export type SubscriptionInvoicesListResult = {
  readonly success: true;
  readonly message: string;
  readonly data: SubscriptionInvoiceView[];
  readonly meta: PaginationMeta;
  readonly requestId: string;
};
