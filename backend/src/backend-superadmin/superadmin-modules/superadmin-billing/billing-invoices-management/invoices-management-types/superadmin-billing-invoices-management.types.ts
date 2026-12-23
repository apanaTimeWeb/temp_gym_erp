// RESPONSIBILITY: Declares strict TypeScript wire contracts and raw PostgreSQL row shapes for billing-invoices-management (Rule 70).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> FE Zod schemas 1:1.

import type {
  INVOICE_DATE_RANGES,
  INVOICE_PAYMENT_METHODS,
  INVOICE_RESPONSE_STATUSES,
  INVOICE_WIRE_STATUSES,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';

export type InvoiceWireStatusFilter = (typeof INVOICE_WIRE_STATUSES)[number];
export type InvoiceResponseStatus = (typeof INVOICE_RESPONSE_STATUSES)[number];
export type InvoicePaymentMethod = (typeof INVOICE_PAYMENT_METHODS)[number];
export type InvoiceDateRangePreset = (typeof INVOICE_DATE_RANGES)[number];
export type InvoiceDbStatus = 'DRAFT' | 'ISSUED' | 'PAID' | 'OVERDUE' | 'FAILED' | 'VOID';
export type InvoiceDbType = 'RECURRING' | 'ONE_TIME' | 'SETUP_FEE';

/** Wire item matching FE SaaSInvoiceSchema 1:1 (optional fields omitted when null). */
export interface InvoiceWireItem {
  id: string;
  tenantId: string;
  tenantName: string;
  amount: number;
  currency: string;
  status: InvoiceResponseStatus;
  issuedAt: string;
  dueDate: string;
  paidAt?: string;
  paymentMethod?: string;
  invoiceType: InvoiceDbType;
  planName: string;
  taxId?: string;
}

/** Tenant picker option matching FE SuperadminBillingInvoicesTenantSchema 1:1. */
export interface InvoiceTenantOptionWireItem {
  id: string;
  name: string;
  plan: string;
}

/** Download/export payload matching FE SuperadminBillingInvoicesDownloadResponseSchema 1:1. */
export interface InvoiceDownloadUrlWirePayload {
  downloadUrl: string;
}

/** Recovery center payload matching FE SuperadminBillingInvoicesV1DataSchema 1:1. */
export interface InvoiceRecoveryCenterWirePayload {
  summary: {
    failed: number;
    inRecovery: number;
    recoveredIncome: number;
    unrecoveredIncome: number;
    currency: string;
  };
  recovery: Array<{
    gym: string;
    invoice: string;
    amount: number;
    currency: string;
    attempts: number;
    nextRetry: string;
    daysLate: number;
    reason: string;
  }>;
  reconciliation: Array<{
    type: string;
    gym: string;
    amount: number;
    currency: string;
    status: string;
  }>;
  policy: {
    firstRetry: string;
    secondRetry: string;
    finalRetry: string;
    gracePeriod: string;
    autoSuspend: string;
  };
}

/** Raw SQL projection returned by invoice list/read/write queries. */
export interface RawPlatformInvoiceRow {
  id: string;
  gym_id: string;
  gym_name: string | null;
  gym_gst_number: string | null;
  gym_plan_label: string | null;
  subscription_plan_name: string | null;
  invoice_number: string;
  subtotal_minor: string | number;
  discount_minor: string | number;
  tax_minor: string | number;
  total_minor: string | number;
  currency: string;
  status: InvoiceDbStatus;
  invoice_type: InvoiceDbType;
  plan_name: string | null;
  payment_method: string | null;
  reference_number: string | null;
  notes: string | null;
  issued_at: Date | string | null;
  due_at: Date | string | null;
  paid_at: Date | string | null;
  pdf_object_key: string | null;
  created_at: Date | string;
}

/** Raw SQL row for tenant selector endpoint. */
export interface RawInvoiceTenantRow {
  id: string;
  gym_name: string;
  plan_label: string | null;
}

/** Raw SQL row for recovery center failed/overdue rows. */
export interface RawRecoveryInvoiceRow {
  gym_name: string | null;
  invoice_number: string;
  total_minor: string | number;
  currency: string;
  recovery_attempts: string | number;
  next_retry_at: Date | string | null;
  days_late: string | number;
  failure_reason: string | null;
}

/** Raw SQL row for recovery center summary aggregates. */
export interface RawRecoverySummaryRow {
  dominant_currency: string | null;
  failed_count: string | number;
  in_recovery_count: string | number;
  recovered_income_minor: string | number;
  unrecovered_income_minor: string | number;
}

/** Raw SQL row for voided invoices reconciliation projection. */
export interface RawReconciliationInvoiceRow {
  gym_name: string | null;
  total_minor: string | number;
  currency: string;
  status: InvoiceDbStatus;
}

/** Raw SQL row for platform_settings recovery policy lookup. */
export interface RawRecoveryPolicySettingRow {
  setting_value_json: Record<string, unknown> | null;
}

/** Normalized filter structure shared by list & export repository queries. */
export interface NormalizedInvoiceFilters {
  search?: string;
  status?: InvoiceWireStatusFilter;
  startDate?: string;
  endDate?: string;
}
