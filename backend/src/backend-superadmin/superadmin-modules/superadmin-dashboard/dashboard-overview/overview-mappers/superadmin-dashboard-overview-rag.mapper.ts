// RESPONSIBILITY: Local PII-free Markdown projection for GET /superadmin/dashboard?format=rag (Rule 117).
// FLOW: @RagResponse(mapDashboardOverviewToRag) -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type { SuperadminDashboardApiDataWire } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-types/superadmin-dashboard-overview.types';

/**
 * Projects dashboard KPIs into a compact PII-free Markdown report (zero owner names, emails, or phones).
 * @param data - Wire dashboard payload returned by QueryService.
 * @returns Markdown string safe for RAG/LLM consumption.
 */
export function mapDashboardOverviewToRag(data: SuperadminDashboardApiDataWire): string {
  const m = data.metrics;
  const lines = [
    '# Superadmin Dashboard Overview',
    '',
    '| Metric | Value |',
    '| --- | --- |',
    `| Currency | ${m.currency} |`,
    `| Total Gyms | ${m.totalGyms} |`,
    `| Active Gyms | ${m.activeGyms} |`,
    `| Suspended Gyms | ${m.suspendedGyms} |`,
    `| Trial Gyms | ${m.trialGyms} |`,
    `| Total End Users | ${m.totalEndUsers} |`,
    `| MRR (minor units) | ${m.monthlyRecurringRevenue} |`,
    `| Overdue Invoices | ${m.overdueInvoicesCount} |`,
    `| Pending Revenue (minor units) | ${m.pendingRevenue} |`,
    `| Trials Expiring (7d) | ${m.trialsExpiringIn7Days ?? 0} |`,
    `| Platform Health Score | ${m.platformHealthScore ?? 'N/A'} |`,
  ];
  return lines.join('\n');
}
