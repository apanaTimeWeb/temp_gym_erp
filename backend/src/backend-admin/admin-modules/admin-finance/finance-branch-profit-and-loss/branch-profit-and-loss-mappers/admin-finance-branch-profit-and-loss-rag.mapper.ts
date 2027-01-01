// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/finance/branch-pnl?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatBranchPnlAsRag() -> text/markdown response.

import type { BranchPnlRecordView } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-types/admin-finance-branch-profit-and-loss.types';

/** Renders token-optimized per-branch P&L Markdown table with zero global helper dependencies. */
export function formatBranchPnlAsRag(rows: readonly BranchPnlRecordView[]): string {
  const lines = [
    '# Branch Profit & Loss Report',
    '',
    `- Branches Returned: ${rows.length}`,
  ];
  for (const r of rows) {
    lines.push(
      `- ${r.branchName} (${r.location}): status=${r.status}, revenueMinor=${r.revenueMinor} ${r.currency}, expensesMinor=${r.expensesMinor}, netProfitMinor=${r.netProfitMinor}, marginPct=${r.marginPct}%, momDelta=${r.momDelta}`,
    );
  }
  return lines.join('\n');
}
