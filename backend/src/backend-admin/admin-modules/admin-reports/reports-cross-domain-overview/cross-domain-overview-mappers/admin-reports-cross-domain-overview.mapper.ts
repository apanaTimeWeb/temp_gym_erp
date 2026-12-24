// RESPONSIBILITY: Pure mapper transforming TENANT_DB snapshot/monthly/branch rows into exact FE Zod schema contract.
// FLOW: QueryService -> mapCrossDomainOverview() -> JSON or RAG mapper.

import { CROSS_DOMAIN_DEFAULTS } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-constants/admin-reports-cross-domain-overview.constants';
import {
  formatPeakWindowLabel,
  toMinorBigInt,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-domain/admin-reports-cross-domain-overview.domain';

import type {
  CrossDomainBranchRaw,
  CrossDomainMonthlyRaw,
  CrossDomainOverviewDataView,
  CrossDomainSnapshotRaw,
} from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-types/admin-reports-cross-domain-overview.types';

function clampPct(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value * 10) / 10));
}

export function mapCrossDomainOverview(input: {
  readonly snapshot: CrossDomainSnapshotRaw;
  readonly monthly: readonly CrossDomainMonthlyRaw[];
  readonly branches: readonly CrossDomainBranchRaw[];
}): CrossDomainOverviewDataView {
  const { snapshot: s } = input;
  const curNet = toMinorBigInt(s.currentGrossMinor) - toMinorBigInt(s.currentRefundsMinor);
  const prevNet = toMinorBigInt(s.prevGrossMinor) - toMinorBigInt(s.prevRefundsMinor);
  const collectionChangePercent =
    prevNet > 0n
      ? Math.round((Number(curNet - prevNet) / Number(prevNet)) * 1000) / 10
      : curNet > 0n
        ? 100
        : 0;
  const healthPct = s.totalFacilities > 0 ? clampPct((s.operatingFacilities / s.totalFacilities) * 100, 0, 100) : 0;

  const monthlyTrends = input.monthly.map((m) => {
    const rev = toMinorBigInt(m.grossMinor) - toMinorBigInt(m.refundsMinor);
    const exp = toMinorBigInt(m.approvedExpensesMinor) + toMinorBigInt(m.paidPayrollMinor);
    return {
      month: m.month,
      revenueMinor: Math.max(0, toSafeMinorNumber(rev)),
      expensesMinor: Math.max(0, toSafeMinorNumber(exp)),
      profitMinor: toSafeMinorNumber(rev - exp),
      checkIns: Math.max(0, Number(m.checkIns ?? 0)),
      newMembers: Math.max(0, Number(m.newMembers ?? 0)),
      netGrowth: Number(m.newMembers ?? 0) - Number(m.cancelledSubs ?? 0),
    };
  });

  const branchBenchmarks = input.branches
    .map((b) => {
      const rev = toMinorBigInt(b.grossMinor) - toMinorBigInt(b.refundsMinor);
      const exp = toMinorBigInt(b.approvedExpensesMinor) + toMinorBigInt(b.paidPayrollMinor);
      const revNum = Math.max(0, toSafeMinorNumber(rev));
      const profitMarginPercent = rev > 0n ? clampPct((Number(rev - exp) / Number(rev)) * 100, -100, 100) : 0;
      const occupancyPercent = b.maxCapacity > 0 ? clampPct((b.openCheckIns / b.maxCapacity) * 100, 0, 100) : 0;
      return {
        id: b.id,
        name: b.name,
        revenueMinor: revNum,
        activeMembers: Math.max(0, Number(b.activeMembers ?? 0)),
        netGrowth: Number(b.newMembers ?? 0) - Number(b.cancelledSubs ?? 0),
        occupancyPercent,
        profitMarginPercent,
      };
    })
    .sort((a, b) => b.revenueMinor - a.revenueMinor || a.name.localeCompare(b.name));

  return {
    summary: {
      currencyCode: /^[A-Z]{3}$/.test(s.currencyCode) ? s.currencyCode : CROSS_DOMAIN_DEFAULTS.CURRENCY,
      totalMonthlyCollectionsMinor: Math.max(0, toSafeMinorNumber(curNet)),
      collectionChangePercent,
      activeMemberCount: Math.max(0, Number(s.activeMemberCount ?? 0)),
      netNewMemberCount: Number(s.newMembersCurrent ?? 0) - Number(s.cancelledSubsCurrent ?? 0),
      avgCheckInPercent: clampPct(Number(s.avgCheckInPercent ?? 0), 0, 100),
      peakWindowLabel: formatPeakWindowLabel(s.peakHour),
      networkHealthPercent: healthPct,
      operatingFacilityCount: Math.max(0, Number(s.operatingFacilities ?? 0)),
    },
    monthlyTrends,
    branchBenchmarks,
  };
}
