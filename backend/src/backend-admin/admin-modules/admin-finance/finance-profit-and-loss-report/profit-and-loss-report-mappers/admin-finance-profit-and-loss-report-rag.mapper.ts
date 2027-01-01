// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/reports/pnl?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatPnLReportAsRag() -> text/markdown response.

import type {
  PnLKpisView,
  PnLRowView,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-types/admin-finance-profit-and-loss-report.types';

/** Renders token-optimized P&L report Markdown with zero global helper dependencies. */
export function formatPnLReportAsRag(data: { readonly pnlSummary: readonly PnLRowView[]; readonly kpis: PnLKpisView }): string {
  const lines = [
    `# Profit & Loss Report (${data.kpis.currency})`,
    '',
    `- Total Revenue (Minor): ${data.kpis.totalRevenueMinor}`,
    `- Total Expenses (Minor): ${data.kpis.totalExpensesMinor}`,
    `- Net Profit (Minor): ${data.kpis.netProfitMinor}`,
    `- Total Payroll (Minor): ${data.kpis.totalPayrollMinor}`,
  ];
  for (const r of data.pnlSummary) {
    lines.push(
      `- ${r.gymName}: revenueMinor=${r.revenueMinor}, staffCostMinor=${r.staffCostMinor}, operationalCostMinor=${r.operationalCostMinor}, netProfitMinor=${r.netProfitMinor}, margin=${r.profitMargin}%`,
    );
  }
  return lines.join('\n');
}
