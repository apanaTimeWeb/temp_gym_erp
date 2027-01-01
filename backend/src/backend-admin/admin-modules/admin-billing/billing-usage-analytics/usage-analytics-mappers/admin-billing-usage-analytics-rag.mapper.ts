// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/usage?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatUsageAnalyticsAsRag() -> text/markdown response.

import type { UsageAnalyticsView } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';

/** Renders token-optimized usage analytics summary with zero global helper dependencies. */
export function formatUsageAnalyticsAsRag(view: UsageAnalyticsView): string {
  return [
    `# Tenant Usage Analytics — ${view.planName} (${view.planTier})`,
    '',
    `- Billing Cycle End: ${view.billingCycleEnd}`,
    `- Monthly Price (Minor): ${view.monthlyPriceMinor} ${view.currency}`,
    `- Active Members: ${view.activeMembers} / ${view.memberLimit}`,
    `- Staff Count: ${view.staffCount} / ${view.staffLimit}`,
    `- Branches: ${view.branchCount} / ${view.branchLimit}`,
    `- Storage (GB): DB ${view.databaseGb} + Media ${view.mediaGb} / ${view.storageLimitGb}`,
    `- SMS Sent: ${view.smsSent} / ${view.smsLimit}`,
    `- API Calls Today: ${view.apiCallsToday} / ${view.apiCallsLimit}`,
    `- History Points: ${view.usageHistory.length}`,
  ].join('\n');
}
