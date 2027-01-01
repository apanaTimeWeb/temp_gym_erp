// RESPONSIBILITY: Maps real TENANT_DB counts, Rule 118 P&L totals, trends, leaderboard, and activity into canonical DashboardStatsView.
// FLOW: QueryService -> mapDashboardStats() -> JSON response or RAG mapper.

import {
  computeRatePercent,
  deriveTrendDirection,
  mapAlertSeverity,
  toBigIntMinor,
  toSafeMinorNumber,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-domain/admin-dashboard-overview.domain';

import type {
  DashboardActivityBundle,
  DashboardBranchPerfRow,
  DashboardCountsRow,
  DashboardFinanceTotalsRow,
  DashboardMonthlyTrendRow,
  DashboardStatsView,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';

export function mapDashboardStats(
  counts: DashboardCountsRow,
  finance: DashboardFinanceTotalsRow,
  trends: readonly DashboardMonthlyTrendRow[],
  branches: readonly DashboardBranchPerfRow[],
  activity: DashboardActivityBundle,
): DashboardStatsView {
  const totalRevenueMinor = toBigIntMinor(finance.grossRevenueMinor) - toBigIntMinor(finance.refundsMinor);
  const periodRevenueMinor = toBigIntMinor(finance.periodGrossRevenueMinor) - toBigIntMinor(finance.periodRefundsMinor);
  const totalExpensesMinor = toBigIntMinor(finance.periodExpensesMinor);
  const netProfitMinor = periodRevenueMinor - totalExpensesMinor;
  const pendingPaymentsMinor = toBigIntMinor(finance.pendingPaymentsMinor);
  const arpmMinor = counts.activeMembers > 0 ? periodRevenueMinor / BigInt(counts.activeMembers) : 0n;

  return {
    totalMembers: counts.totalMembers,
    activeMembers: counts.activeMembers,
    newMembersThisMonth: counts.newMembersInPeriod,
    totalRevenue: toSafeMinorNumber(totalRevenueMinor),
    totalRevenueMinor: totalRevenueMinor.toString(),
    monthlyRevenue: toSafeMinorNumber(periodRevenueMinor),
    monthlyRevenueMinor: periodRevenueMinor.toString(),
    netProfit: toSafeMinorNumber(netProfitMinor),
    netProfitMinor: netProfitMinor.toString(),
    totalExpenses: toSafeMinorNumber(totalExpensesMinor),
    totalExpensesMinor: totalExpensesMinor.toString(),
    pendingPayments: toSafeMinorNumber(pendingPaymentsMinor),
    pendingPaymentsMinor: pendingPaymentsMinor.toString(),
    totalStaff: counts.totalStaff,
    activeStaff: counts.activeStaff,
    totalProducts: counts.totalProducts,
    lowStockCount: counts.lowStockCount,
    totalInquiries: counts.totalInquiries,
    newInquiries: counts.newInquiries,
    cancellationRate: computeRatePercent(counts.cancelledSubsInPeriod, counts.totalSubsInPeriod),
    retentionRate: computeRatePercent(counts.retainedSubsCount, counts.totalMembers),
    arpm: toSafeMinorNumber(arpmMinor),
    arpmMinor: arpmMinor.toString(),
    memberGrowth: trends.map((t) => ({ month: t.month, count: t.memberCount })),
    revenueTrend: trends.map((t) => {
      const rev = toBigIntMinor(t.grossRevenueMinor) - toBigIntMinor(t.refundsMinor);
      const prof = rev - toBigIntMinor(t.expensesMinor);
      return {
        month: t.month,
        revenue: toSafeMinorNumber(rev),
        revenueMinor: rev.toString(),
        profit: toSafeMinorNumber(prof),
        profitMinor: prof.toString(),
      };
    }),
    membersByPlan: activity.membersByPlan,
    membersByStatus: {
      active: counts.activeMembers,
      pending: counts.pendingMembers,
      expired: counts.expiredMembers,
    },
    branchLeaderboard: branches.map((b) => {
      const current = toBigIntMinor(b.currentNetMinor);
      const previous = toBigIntMinor(b.previousNetMinor);
      return {
        id: b.id,
        name: b.name,
        revenue: toSafeMinorNumber(current),
        revenueMinor: current.toString(),
        activeMembers: b.activeMembers,
        trend: deriveTrendDirection(current, previous),
      };
    }),
    systemAlerts: activity.systemAlerts.map((a) => ({
      id: a.id,
      message: a.message,
      severity: mapAlertSeverity(a.severity),
      date: a.date,
    })),
    todayAttendance: activity.todayAttendance,
    expiringThisWeek: activity.expiringThisWeek,
    totalInquiriesOpen: counts.totalInquiriesOpen,
    avgAttendance: activity.avgAttendance,
    renewalsPending: counts.renewalsPending,
    expiringMemberships: activity.expiringMemberships,
    attendanceTrend: activity.attendanceTrend,
    currency: finance.currency,
    hasMixedCurrencies: finance.hasMixedCurrencies,
    currencyTotals: [...finance.currencyTotals],
  };
}
