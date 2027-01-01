// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/finance/summary?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatFinanceSummaryAsRag() -> text/markdown response.

import type { FinanceSummaryDataView } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';

/** Renders token-optimized finance summary Markdown with zero global helper dependencies. */
export function formatFinanceSummaryAsRag(data: FinanceSummaryDataView): string {
  const periodLabel = data.periodStart && data.periodEnd ? `${data.periodStart}..${data.periodEnd}` : 'all-time';
  const methods = data.revenueByMethodBreakdown
    .map((m) => `${m.method}=${m.amountMinor}(${m.count})`)
    .join(', ');
  const lines = [
    `# Finance Summary (${data.currency}, ${data.range}: ${periodLabel})`,
    '',
    `- Total Revenue (All-Time Minor): ${data.totalRevenueMinor}`,
    `- Period Revenue (Minor): ${data.monthlyRevenueMinor}`,
    `- Pending Amount (Minor): ${data.pendingAmountMinor}`,
    `- Total Expenses (Approved + Paid Payroll Minor): ${data.totalExpensesMinor}`,
    `- Net Profit (All-Time Minor): ${data.netProfitMinor}`,
    `- Period Net Profit (Minor): ${data.periodNetProfitMinor}`,
    `- Settled Payments Count: ${data.totalPayments}`,
    `- Other Methods Minor (CHEQUE + ONLINE_GATEWAY): ${data.otherMethodsMinor}`,
    `- Methods: ${methods}`,
    `- Series Buckets: ${data.monthlyData.length}`,
  ];
  return lines.join('\n');
}
