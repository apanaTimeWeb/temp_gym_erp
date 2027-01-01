// RESPONSIBILITY: Projects tenant health score rows into compact PII-free RAG markdown (Rules 35 & 117).
// FLOW: QueryController (?format=rag) -> mapHealthReportToRag() -> text/markdown.

import type { TenantHealthScoreWire } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-health/reports-health-types/superadmin-analytics-reports-health.types';

/** Projects tenant health rows into token-efficient RAG markdown without owner/contact PII. */
export function mapHealthReportToRag(items: readonly TenantHealthScoreWire[]): string {
  if (items.length === 0) {
    return '# Tenant Health Report\nNo gyms match the selected filters.';
  }
  const rows = items.map(
    (item) =>
      `- ${item.gymName} | ${item.plan} | score=${item.score} (${item.grade}) | payment=${item.paymentHealth} | members=${item.memberCount} | usage=${item.featureUsage}% | openTickets=${item.supportTickets} | lastLogin=${item.lastLogin || 'never'}`,
  );
  return ['# Tenant Health Report', ...rows].join('\n');
}
