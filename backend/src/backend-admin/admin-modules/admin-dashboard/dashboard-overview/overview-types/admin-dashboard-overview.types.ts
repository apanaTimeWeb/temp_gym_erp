// RESPONSIBILITY: Internal TENANT_DB row types and canonical API response contracts for dashboard-overview (Rules 95, 109, 118).
// FLOW: Repos -> Mappers -> QueryService -> QueryController.

import type { DashboardRange } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';

export type DashboardTrendDirection = 'UP' | 'DOWN' | 'FLAT';
export type DashboardAlertSeverity = 'HIGH' | 'MEDIUM' | 'LOW';

export interface ResolvedDashboardWindow {
  readonly range: DashboardRange;
  readonly startDate: string;
  readonly endDate: string;
  readonly prevStartDate: string;
  readonly prevEndDate: string;
  readonly todayDate: string;
  readonly trendMonths: number;
  readonly timezone: string;
}

export interface DashboardCountsRow {
  readonly totalMembers: number;
  readonly activeMembers: number;
  readonly expiredMembers: number;
  readonly pendingMembers: number;
  readonly newMembersInPeriod: number;
  readonly totalStaff: number;
  readonly activeStaff: number;
  readonly totalProducts: number;
  readonly lowStockCount: number;
  readonly totalInquiries: number;
  readonly newInquiries: number;
  readonly totalInquiriesOpen: number;
  readonly totalSubsInPeriod: number;
  readonly cancelledSubsInPeriod: number;
  readonly retainedSubsCount: number;
  readonly renewalsPending: number;
}

export interface DashboardCurrencyTotal {
  readonly currency: string;
  readonly revenueMinor: string;
  readonly transactionCount: number;
}

export interface DashboardFinanceTotalsRow {
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly currencyTotals: readonly DashboardCurrencyTotal[];
  readonly grossRevenueMinor: string;
  readonly refundsMinor: string;
  readonly expensesMinor: string;
  readonly periodGrossRevenueMinor: string;
  readonly periodRefundsMinor: string;
  readonly periodExpensesMinor: string;
  readonly pendingPaymentsMinor: string;
}

export interface DashboardMonthlyTrendRow {
  readonly month: string;
  readonly grossRevenueMinor: string;
  readonly refundsMinor: string;
  readonly expensesMinor: string;
  readonly memberCount: number;
}

export interface DashboardBranchPerfRow {
  readonly id: string;
  readonly name: string;
  readonly currentNetMinor: string;
  readonly previousNetMinor: string;
  readonly activeMembers: number;
}

export interface DashboardPlanBreakdownRow {
  readonly plan: string;
  readonly count: number;
}

export interface DashboardAttendanceTrendRow {
  readonly date: string;
  readonly count: number;
}

export interface DashboardExpiringMemberRow {
  readonly id: string;
  readonly name: string;
  readonly branch: string;
  readonly plan: string;
  readonly expiryDate: string;
  readonly daysLeft: number;
}

export interface DashboardSystemAlertRow {
  readonly id: string;
  readonly message: string;
  readonly severity: string;
  readonly date: string;
}

export interface DashboardActivityBundle {
  readonly membersByPlan: DashboardPlanBreakdownRow[];
  readonly todayAttendance: number;
  readonly avgAttendance: number;
  readonly expiringThisWeek: number;
  readonly expiringMemberships: DashboardExpiringMemberRow[];
  readonly attendanceTrend: DashboardAttendanceTrendRow[];
  readonly systemAlerts: DashboardSystemAlertRow[];
}

export interface DashboardStatsView {
  readonly totalMembers: number;
  readonly activeMembers: number;
  readonly newMembersThisMonth: number;
  readonly totalRevenue: number;
  readonly totalRevenueMinor: string;
  readonly monthlyRevenue: number;
  readonly monthlyRevenueMinor: string;
  readonly netProfit: number;
  readonly netProfitMinor: string;
  readonly totalExpenses: number;
  readonly totalExpensesMinor: string;
  readonly pendingPayments: number;
  readonly pendingPaymentsMinor: string;
  readonly totalStaff: number;
  readonly activeStaff: number;
  readonly totalProducts: number;
  readonly lowStockCount: number;
  readonly totalInquiries: number;
  readonly newInquiries: number;
  readonly cancellationRate: number;
  readonly retentionRate: number;
  readonly arpm: number;
  readonly arpmMinor: string;
  readonly memberGrowth: Array<{ readonly month: string; readonly count: number }>;
  readonly revenueTrend: Array<{
    readonly month: string;
    readonly revenue: number;
    readonly revenueMinor: string;
    readonly profit: number;
    readonly profitMinor: string;
  }>;
  readonly membersByPlan: Array<{ readonly plan: string; readonly count: number }>;
  readonly membersByStatus: { readonly active: number; readonly pending: number; readonly expired: number };
  readonly branchLeaderboard: Array<{
    readonly id: string;
    readonly name: string;
    readonly revenue: number;
    readonly revenueMinor: string;
    readonly activeMembers: number;
    readonly trend: DashboardTrendDirection;
  }>;
  readonly systemAlerts: Array<{
    readonly id: string;
    readonly message: string;
    readonly severity: DashboardAlertSeverity;
    readonly date: string;
  }>;
  readonly todayAttendance: number;
  readonly expiringThisWeek: number;
  readonly totalInquiriesOpen: number;
  readonly avgAttendance: number;
  readonly renewalsPending: number;
  readonly expiringMemberships: DashboardExpiringMemberRow[];
  readonly attendanceTrend: DashboardAttendanceTrendRow[];
  readonly currency: string;
  readonly hasMixedCurrencies: boolean;
  readonly currencyTotals: DashboardCurrencyTotal[];
}

export type DashboardStatsResult = {
  readonly success: true;
  readonly message: string;
  readonly data: DashboardStatsView;
  readonly requestId: string;
};
