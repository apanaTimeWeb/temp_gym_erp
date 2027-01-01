// RESPONSIBILITY: Local PII/taxId-free Markdown projection for GET /invoices?format=rag (Rule 117).
// FLOW: @RagResponse(mapInvoicesToRag) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import { formatMinorUnitsForExport } from '@/core/utils/minor-unit.utils';

import type { InvoiceWireItem } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

/** Neutralizes markdown pipe/newline tokens to keep table output intact. */
function safeCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

/** Projects paginated SaaS invoices into token-efficient Markdown omitting taxId/GST identifiers. */
export function mapInvoicesToRag(items: InvoiceWireItem[]): string {
  if (!Array.isArray(items) || items.length === 0) {
    return '# Superadmin SaaS Invoices\n\nNo invoices matched the supplied filters.';
  }

  const lines = [
    '# Superadmin SaaS Invoices',
    '',
    '| Invoice ID | Tenant | Plan | Type | Status | Amount | Currency | Issued | Due |',
    '| --- | --- | --- | --- | --- | ---: | --- | --- | --- |',
  ];

  for (const inv of items) {
    const formatted = formatMinorUnitsForExport(BigInt(inv.amount), inv.currency);
    lines.push(
      `| ${safeCell(inv.id)} | ${safeCell(inv.tenantName)} | ${safeCell(inv.planName)} | ${inv.invoiceType} | ${inv.status} | ${formatted} | ${inv.currency} | ${inv.issuedAt.slice(0, 10)} | ${inv.dueDate.slice(0, 10)} |`,
    );
  }
  return lines.join('\n');
}
