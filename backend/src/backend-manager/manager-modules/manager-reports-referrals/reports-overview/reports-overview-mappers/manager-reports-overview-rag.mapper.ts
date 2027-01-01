// RESPONSIBILITY: Projects ReportSummary into concise Markdown for GET ?format=rag (Rule 117).
// FLOW: QueryController (@RagResponse) -> mapReportsSummaryToRag -> text/markdown; charset=utf-8.

import type { ReportSummaryWireData } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-types/manager-reports-overview.types';

function inr(minor: number): string {
  return `INR ${(minor / 100).toFixed(2)}`;
}

/** Renders branch KPIs and P&L highlights as Markdown (zero raw member PII). */
export function mapReportsSummaryToRag(summary: ReportSummaryWireData): string {
  const { kpis } = summary;
  return [
    '# Manager Reports Summary',
    '',
    `- **Net Revenue:** ${inr(kpis.totalRevenue)}`,
    `- **Approved Expenses:** ${inr(kpis.totalExpenses)}`,
    `- **Net Profit:** ${inr(kpis.netProfit)}`,
    `- **Members:** ${kpis.activeMembers} active / ${kpis.totalMembers} total (+${kpis.newMembersThisMonth} this month)`,
    `- **Avg Attendance Rate:** ${kpis.avgAttendanceRate}%`,
    `- **Churn Rate:** ${kpis.churnRate}%`,
    `- **Trainers Tracked:** ${summary.trainerPerformance.length}`,
  ].join('\n');
}
