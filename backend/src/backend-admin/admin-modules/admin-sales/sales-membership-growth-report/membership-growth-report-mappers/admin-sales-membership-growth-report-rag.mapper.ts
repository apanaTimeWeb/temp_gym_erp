// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for membership growth report (?format=rag).
// FLOW: QueryService -> formatMemGrowthAsRag() -> text/markdown response.

import type { MembershipGrowthRowView } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-types/admin-sales-membership-growth-report.types';

export function formatMemGrowthAsRag(rows: readonly MembershipGrowthRowView[]): string {
  return [
    `# Membership Growth Report (${rows.length} branches)`,
    '',
    ...rows.map(
      (r) => `- ${r.gymName}: active=${r.activeMembers} new=${r.newMembers} renewals=${r.renewals} exits=${r.exits} net=${r.netGrowth}`,
    ),
  ].join('\n');
}
