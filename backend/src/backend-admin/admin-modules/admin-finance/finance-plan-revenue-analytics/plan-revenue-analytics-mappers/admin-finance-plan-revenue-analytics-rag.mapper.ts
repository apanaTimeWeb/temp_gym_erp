// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/plans/fetchPlanRevenue?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatPlanRevenueAsRag() -> text/markdown response.

import type { PlanRevenueRecordView } from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-types/admin-finance-plan-revenue-analytics.types';

/** Renders token-optimized plan revenue attribution Markdown with zero global helper dependencies. */
export function formatPlanRevenueAsRag(rows: readonly PlanRevenueRecordView[]): string {
  const lines = ['# Plan Revenue Analytics', '', `- Plans Returned: ${rows.length}`];
  for (const r of rows) {
    lines.push(
      `- ${r.planName} (${r.tier}): revenueMinor=${r.totalRevenueMinor} ${r.currency}, activeSubs=${r.activeSubscriptions}, newSignups=${r.newSignups}, renewalRate=${r.renewalRate}%`,
    );
  }
  return lines.join('\n');
}
