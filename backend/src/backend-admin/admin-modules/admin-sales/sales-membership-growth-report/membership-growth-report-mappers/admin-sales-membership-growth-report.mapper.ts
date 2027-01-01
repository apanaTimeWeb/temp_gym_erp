// RESPONSIBILITY: Pure mapper transforming TENANT_DB membership growth rows into FE reportMembershipDataSchema contract.
// FLOW: QueryService -> mapMembershipGrowthRows() -> JSON or RAG mapper.

import type {
  MemGrowthRawRow,
  MembershipGrowthRowView,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-types/admin-sales-membership-growth-report.types';

export function mapMembershipGrowthRows(rows: readonly MemGrowthRawRow[]): MembershipGrowthRowView[] {
  return rows.map((r) => {
    const newMembers = Math.max(0, Number(r.newMembers ?? 0));
    const renewals = Math.max(0, Number(r.renewals ?? 0));
    const exits = Math.max(0, Number(r.exits ?? 0));
    return {
      gymId: r.gymId,
      gymName: r.gymName,
      newMembers,
      renewals,
      exits,
      netGrowth: newMembers - exits,
      activeMembers: Math.max(0, Number(r.activeMembers ?? 0)),
    };
  });
}
