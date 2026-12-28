// RESPONSIBILITY: Pure mapper assembling ManagerDashboardOverviewStatsWire from concern-split repository snapshots (Rules 34, 109, 118).
// FLOW: QueryService -> assembleDashboardOverviewStats() -> ApiSuccess<ManagerDashboardOverviewStatsWire>.

import {
  computeChurnRate,
  computePercentChange,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-domain/manager-dashboard-overview.domain';

import type {
  ManagerDashboardOverviewStatsWire,
  OverviewFinanceSnapshot,
  OverviewListsSnapshot,
  OverviewMetricsSnapshot,
} from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

/** Combines metrics, settled finance, and list snapshots without mutating minor-unit amounts. */
export function assembleDashboardOverviewStats(
  metrics: OverviewMetricsSnapshot,
  finance: OverviewFinanceSnapshot,
  lists: OverviewListsSnapshot,
): ManagerDashboardOverviewStatsWire {
  return {
    totalMembers: metrics.totalMembers,
    activeMembers: metrics.activeMembers,
    newMembersThisMonth: metrics.newMembersThisMonth,
    totalRevenue: finance.totalRevenueMinor,
    monthlyRevenue: finance.monthlyRevenueMinor,
    pendingPayments: finance.pendingPaymentsMinor,
    totalStaff: metrics.totalStaff,
    activeStaff: metrics.activeStaff,
    totalProducts: metrics.totalProducts,
    lowStockCount: metrics.lowStockCount,
    totalInquiries: metrics.totalInquiries,
    newInquiries: metrics.newInquiries,
    todayAttendance: metrics.todayAttendance,
    trainerAttendance: { present: metrics.trainerPresent, total: metrics.trainerTotal },
    memberGrowth: lists.memberGrowth,
    revenueChart: finance.revenueChart,
    membersByPlan: lists.membersByPlan,
    membersByStatus: lists.membersByStatus,
    recentMembers: lists.recentMembers,
    totalRecentMembers: lists.totalRecentMembers,
    recentPayments: lists.recentPayments,
    pendingPaymentsList: lists.pendingPaymentsList,
    expiringMemberships: lists.expiringMemberships,
    churnRate: computeChurnRate(metrics.churnedCount, metrics.totalMembers),
    revenueGrowthPercent: computePercentChange(
      finance.monthlyRevenueMinor,
      finance.prevMonthRevenueMinor,
    ),
    todayCollection: finance.todayCollectionMinor,
    frozenMembershipsCount: metrics.frozenMembershipsCount,
    totalPTRevenue: metrics.totalPTRevenueMinor,
  };
}
