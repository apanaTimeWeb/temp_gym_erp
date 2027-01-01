// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/reports/revenue?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatRevenueReportAsRag() -> text/markdown response.

import type { RevenueReportDataView } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-types/admin-finance-revenue-report.types';

/** Renders token-optimized revenue report Markdown with zero global helper dependencies. */
export function formatRevenueReportAsRag(data: RevenueReportDataView): string {
  const lines = [
    `# Revenue Report (${data.kpis.currency})`,
    '',
    `- Total Revenue (Minor): ${data.kpis.totalRevenueMinor}`,
    `- Total Expenses (Minor): ${data.kpis.totalExpensesMinor}`,
    `- Net Profit (Minor): ${data.kpis.netProfitMinor}`,
    `- Total Payroll (Minor): ${data.kpis.totalPayrollMinor}`,
    `- Members: ${data.kpis.totalMembers} total (+${data.kpis.newMembers} new)`,
    `- Avg Attendance Rate: ${data.kpis.avgAttendanceRate}%`,
    `- Methods: ${data.revenueByMethod.map((m) => `${m.method}=${m.amountMinor}(${m.count})`).join(', ') || 'none'}`,
    `- Monthly Buckets: ${data.monthlyRevenue.length}`,
  ];
  return lines.join('\n');
}
