// RESPONSIBILITY: Local self-contained PII-masked Markdown RAG projection mapper for sales-pending-payments (?format=rag).
// FLOW: QueryService -> formatSalesPendingAsRag() -> text/markdown response.

import type { SalesPendingDataView } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-types/admin-sales-pending-payments.types';

export function formatSalesPendingAsRag(data: SalesPendingDataView): string {
  return [
    `# Sales Pending Payments (${data.members.length} of ${data.total}, page ${data.meta.page}/${Math.max(1, data.meta.totalPages)})`,
    '',
    ...data.members.map(
      (m) =>
        `- ${m.name} (${m.phone}): branch=${m.branch} plan=${m.plan} status=${m.status} due=${m.pendingAmountMinor} ${m.currencyCode} overdueDays=${m.daysOverdue}`,
    ),
  ].join('\n');
}
