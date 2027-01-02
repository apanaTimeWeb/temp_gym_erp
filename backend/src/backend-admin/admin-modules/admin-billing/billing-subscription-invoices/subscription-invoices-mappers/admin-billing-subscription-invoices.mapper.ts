// RESPONSIBILITY: Maps MASTER_DB invoice rows to canonical JSON view DTOs (private object key withheld) and Rule 117 Markdown RAG projections.
// FLOW: QueryService -> mappers -> HTTP response.

import {
  toMinorString,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-domain/admin-billing-subscription-invoices.domain';

import type {
  SubscriptionInvoiceRawRow,
  SubscriptionInvoiceView,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-types/admin-billing-subscription-invoices.types';

function toIso(value: Date | string | null): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function escapeCell(value: string): string {
  return value.replace(/[\r\n|]+/g, ' ').trim();
}

export function mapSubscriptionInvoiceRow(row: SubscriptionInvoiceRawRow): SubscriptionInvoiceView {
  const amountMinor = toMinorString(row.total_minor);
  const subtotalMinor = toMinorString(row.subtotal_minor);
  const discountMinor = toMinorString(row.discount_minor);
  const taxMinor = toMinorString(row.tax_minor);

  return {
    id: row.id,
    invoiceNo: row.invoice_number,
    date: toIso(row.issued_at) ?? toIso(row.created_at) ?? '',
    dueDate: toIso(row.due_at),
    paidAt: toIso(row.paid_at),
    amount: toSafeMinorNumber(amountMinor),
    amountMinor,
    subtotalMinor,
    discountMinor,
    taxMinor,
    taxAmount: toSafeMinorNumber(taxMinor),
    currency: row.currency,
    status: row.status,
    invoiceType: row.invoice_type,
    planName: row.plan_name?.trim() || 'SaaS Subscription',
    billingCycle: row.billing_cycle ?? 'MONTHLY',
    pdfUrl: `/api/v1/admin/subscriptions/invoices/${row.id}/pdf`,
    hasPdf: true,
    notes: row.notes,
  };
}

export function formatInvoicesAsRag(invoices: readonly SubscriptionInvoiceView[], total: number): string {
  if (invoices.length === 0) {
    return `# Subscription Invoices\n\nNo invoices found (total: ${total}).`;
  }
  return [
    `# Subscription Invoices (${invoices.length} of ${total})`,
    '',
    '| Invoice No | Plan | Cycle | Amount (Minor) | Currency | Status | Date |',
    '|---|---|---|---|---|---|---|',
    ...invoices.map(
      (i) => `| ${escapeCell(i.invoiceNo)} | ${escapeCell(i.planName)} | ${i.billingCycle} | ${i.amountMinor} | ${i.currency} | ${i.status} | ${i.date} |`,
    ),
  ].join('\n');
}
