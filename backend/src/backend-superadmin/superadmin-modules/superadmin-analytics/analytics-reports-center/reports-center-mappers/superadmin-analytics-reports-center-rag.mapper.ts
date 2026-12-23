// RESPONSIBILITY: Projects monthly revenue report rows into compact PII-free RAG markdown (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapRevenueReportToRag() -> text/markdown.

import type { RevenueRowWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-center/reports-center-types/superadmin-analytics-reports-center.types';

/** Projects revenue rows into token-efficient RAG markdown (zero PII). */
export function mapRevenueReportToRag(items: readonly RevenueRowWire[]): string {
  if (items.length === 0) {
    return '# Revenue Report\nNo subscription revenue activity matches the selected period.';
  }
  const rows = items.map(
    (item) =>
      `- ${item.month} | mrr=${item.mrr} | new=${item.newRevenue} | cancelled=${item.cancelledRevenue} | net=${item.netRevenue} | tenants=${item.tenantCount}`,
  );
  return ['# Revenue Report', ...rows].join('\n');
}
