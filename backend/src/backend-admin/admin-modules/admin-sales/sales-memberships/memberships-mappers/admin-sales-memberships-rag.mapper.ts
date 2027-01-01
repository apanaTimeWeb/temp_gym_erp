// RESPONSIBILITY: Local self-contained PII-masked Markdown RAG projection mapper for sales-memberships (?format=rag).
// FLOW: QueryService -> formatSalesMembershipsAsRag() -> text/markdown response.

import type { SalesMembershipsDataView } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-types/admin-sales-memberships.types';

export function formatSalesMembershipsAsRag(data: SalesMembershipsDataView): string {
  return [
    `# Sales Memberships (${data.members.length} of ${data.total}, page ${data.meta.page}/${Math.max(1, data.meta.totalPages)})`,
    '',
    ...data.members.map(
      (m) =>
        `- ${m.name} (${m.phone}): branch=${m.branch} plan=${m.plan.name} status=${m.status} expiry=${m.expiryDate} paid=${m.paidAmountMinor} pending=${m.pendingAmountMinor} ${m.currencyCode}`,
    ),
  ].join('\n');
}
