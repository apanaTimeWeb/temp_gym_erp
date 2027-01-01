// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for sales membership report (?format=rag).
// FLOW: QueryService -> formatSalesMemReportAsRag() -> text/markdown response.

import type { SalesMemReportDataView } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-types/admin-sales-membership-report.types';

export function formatSalesMemReportAsRag(data: SalesMemReportDataView): string {
  const t = data.totals;
  return [
    `# Sales Membership Report (${data.report.length} plans, ${t.currencyCode})`,
    `Totals: active=${t.activeCount} receivable=${t.totalReceivableMinor} received=${t.totalReceivedMinor} remaining=${t.remainingMinor} refunds=${t.refundsMinor} netRevenue=${t.revenueMinor}`,
    '',
    ...data.report.map(
      (r) =>
        `- ${r.plan}: members=${r.totalMembers} active=${r.activeMembers} receivable=${r.receivableMinor} received=${r.receivedMinor} remaining=${r.remainingMinor} renewals=${r.renewalCount}`,
    ),
  ].join('\n');
}
