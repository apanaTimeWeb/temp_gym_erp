// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/reports/payroll?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatPayrollReportAsRag() -> text/markdown response.

import type { PayrollSummaryRowView } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-types/admin-finance-payroll-report.types';

/** Renders token-optimized payroll report Markdown with zero global helper dependencies. */
export function formatPayrollReportAsRag(rows: readonly PayrollSummaryRowView[]): string {
  const lines = [
    '# Payroll Summary Report',
    '',
    `- Branches Returned: ${rows.length}`,
  ];
  for (const r of rows) {
    lines.push(
      `- ${r.gymName}: staff=${r.totalStaff}, totalPayrollMinor=${r.totalPayrollMinor} ${r.currency}, paidMinor=${r.paidMinor}, pendingMinor=${r.pendingMinor}, advancesMinor=${r.advancesMinor}`,
    );
  }
  return lines.join('\n');
}
