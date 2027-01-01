// RESPONSIBILITY: Projects aggregate SaaS revenue KPIs into compact RAG markdown (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapAnalyticsDashboardToRag() -> text/markdown.

import type { AnalyticsApiDataWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-dashboard/dashboard-types/superadmin-analytics-dashboard.types';

/** Projects aggregate revenue KPIs and recent months into token-efficient RAG markdown (zero PII). */
export function mapAnalyticsDashboardToRag(data: AnalyticsApiDataWire): string {
  const { metrics, monthly } = data;
  const lines = [
    '# Superadmin Revenue Analytics',
    `- **Currency:** ${metrics.currency}`,
    `- **MRR (minor):** ${metrics.mrr} (delta: ${metrics.mrrDeltaPercent}%)`,
    `- **ARR (minor):** ${metrics.arr}`,
    `- **ARPU (minor):** ${metrics.arpu}`,
    `- **Active Gyms:** ${metrics.activeTenants}`,
    `- **Churn Rate:** ${metrics.cancellationRate}%`,
    `- **LTV (minor):** ${metrics.ltv}`,
    `- **CAC (minor):** ${metrics.cac}`,
    `- **Series Points:** ${monthly.length}`,
  ];
  return lines.join('\n');
}
