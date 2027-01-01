// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/gyms/comparison?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatGymsComparisonAsRag() -> text/markdown response.

import type { ComparisonBranchView } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-types/admin-gyms-comparison.types';

/** Renders token-optimized branch comparison Markdown with zero global helper dependencies. */
export function formatGymsComparisonAsRag(branches: readonly ComparisonBranchView[]): string {
  const lines = [
    `# Branch Comparison (${branches.length} branches)`,
    '',
    ...branches.map(
      (b) =>
        `- ${b.name} (${b.branchCode}, ${b.status}): rev=${b.revenueMinor} exp=${b.expensesMinor} net=${b.netProfitMinor} ${b.currencyCode} | members=${b.studentsCount} staff=${b.staffCount} occ=${b.currentOccupancy}/${b.maxCapacity}`,
    ),
  ];
  return lines.join('\n');
}
