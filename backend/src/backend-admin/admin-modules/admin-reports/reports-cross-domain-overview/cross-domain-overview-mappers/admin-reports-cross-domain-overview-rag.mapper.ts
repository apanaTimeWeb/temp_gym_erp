// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for cross-domain overview (?format=rag) (Rule 117 & Gate 13).
// FLOW: QueryService -> formatCrossDomainOverviewAsRag() -> text/markdown response.

import type { CrossDomainOverviewDataView } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-types/admin-reports-cross-domain-overview.types';

/** Renders token-optimized executive overview Markdown with zero global helper dependencies. */
export function formatCrossDomainOverviewAsRag(data: CrossDomainOverviewDataView): string {
  const { summary: s } = data;
  return [
    `# Cross-Domain Executive Overview (${s.currencyCode})`,
    '',
    `- Monthly Collections (Minor): ${s.totalMonthlyCollectionsMinor} (MoM ${s.collectionChangePercent}%)`,
    `- Active Members: ${s.activeMemberCount} (Net New ${s.netNewMemberCount})`,
    `- Avg Check-In: ${s.avgCheckInPercent}% (Peak ${s.peakWindowLabel})`,
    `- Network Health: ${s.networkHealthPercent}% (${s.operatingFacilityCount} active branches)`,
    `- Monthly Trend Buckets: ${data.monthlyTrends.length}`,
    `- Branch Benchmarks: ${data.branchBenchmarks.length}`,
  ].join('\n');
}
