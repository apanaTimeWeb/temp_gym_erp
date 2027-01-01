// RESPONSIBILITY: Maps real TENANT_DB branch benchmark rows under Rule 95/109/118 BIGINT precision including equipment inventory.
// FLOW: QueryService -> mapComparisonBranches() -> JSON or RAG mapper.

import { GYMS_COMPARISON_DEFAULTS } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-constants/admin-gyms-comparison.constants';
import {
  toMinorBigInt,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-domain/admin-gyms-comparison.domain';

import type {
  ComparisonBranchView,
  GymsComparisonRawRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-types/admin-gyms-comparison.types';

/** Pure mapper projecting real TENANT_DB.equipment counts with equipmentCountAvailable=true (FCR-142). */
export function mapComparisonBranches(rows: readonly GymsComparisonRawRow[]): ComparisonBranchView[] {
  return rows.map((r) => {
    const rev = toMinorBigInt(r.grossRevenueMinor) - toMinorBigInt(r.refundsMinor);
    const approvedExp = toMinorBigInt(r.approvedExpensesMinor);
    const payroll = toMinorBigInt(r.paidPayrollMinor);
    const exp = approvedExp + payroll;
    const net = rev - exp;
    const location = [r.address, r.city, r.state]
      .map((s) => s?.trim() ?? '')
      .filter((s) => s.length > 0)
      .join(', ');

    return {
      id: r.id,
      name: r.name,
      branchCode: r.code,
      location,
      status: r.isActive ? 'ACTIVE' : 'INACTIVE',
      revenue: toSafeMinorNumber(rev),
      revenueMinor: rev.toString(),
      expenses: toSafeMinorNumber(exp),
      expensesMinor: exp.toString(),
      approvedExpensesMinor: approvedExp.toString(),
      paidPayrollMinor: payroll.toString(),
      netProfit: toSafeMinorNumber(net),
      netProfitMinor: net.toString(),
      studentsCount: Math.max(0, Number(r.activeMembersCount ?? 0)),
      staffCount: Math.max(0, Number(r.staffCount ?? 0)),
      equipmentCount: Math.max(0, Number(r.equipmentCount ?? 0)),
      equipmentCountAvailable: true,
      currentOccupancy: Math.max(0, Number(r.currentOccupancy ?? 0)),
      maxCapacity: Math.max(0, Number(r.maxCapacity ?? 0)),
      openingTime: r.openingTime ?? null,
      closingTime: r.closingTime ?? null,
      currencyCode: r.currency || GYMS_COMPARISON_DEFAULTS.CURRENCY,
    };
  });
}
