// RESPONSIBILITY: Declares TypeScript wire, DB row, date-window, and aggregate contracts for dashboard-overview.
// FLOW: Repos -> Domain/Mappers -> QueryService -> QueryController -> ApiSuccess<ManagerDashboardOverviewStatsWire>.

import type { DASHBOARD_OVERVIEW_RANGE_VALUES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants';

export type DashboardDateRangePreset = (typeof DASHBOARD_OVERVIEW_RANGE_VALUES)[number];

export interface ResolvedDateWindow {
  readonly range: DashboardDateRangePreset;
  readonly startDate: string;
  readonly endDate: string;
  readonly todayDate: string;
  readonly timezone: string;
  readonly monthPrefix: string;
  readonly prevMonthPrefix: string;
}

export interface DashboardMonthCountPoint {
  month: string;
  count: number;
}

export interface DashboardRevenuePoint {
  month: string;
  revenue: number;
}

export interface DashboardRecentMemberWire {
  id: string;
  name: string;
  plan: string;
  status: string;
  joinDate: string;
  paidAmount: number;
}

export interface DashboardRecentPaymentWire {
  id: string;
  invoiceNumber: string;
  amount: number;
  method: string;
  paidAt: string;
  member: { name: string };
}

export interface DashboardDueItemWire {
  id: string;
  name: string;
  pendingAmount: number;
  expiryDate: string;
}

/** Complete wire payload matching frontend managerDashboardOverviewStatsSchema 1:1 (Rule 109 minor units). */
export interface ManagerDashboardOverviewStatsWire {
  totalMembers: number;
  activeMembers: number;
  newMembersThisMonth: number;
  totalRevenue: number;
  monthlyRevenue: number;
  pendingPayments: number;
  totalStaff: number;
  activeStaff: number;
  totalProducts: number;
  lowStockCount: number;
  totalInquiries: number;
  newInquiries: number;
  todayAttendance: number;
  trainerAttendance: { present: number; total: number };
  memberGrowth: DashboardMonthCountPoint[];
  revenueChart: DashboardRevenuePoint[];
  membersByPlan: Array<{ plan: string; count: number }>;
  membersByStatus: { active: number; pending: number; expired: number };
  recentMembers: DashboardRecentMemberWire[];
  totalRecentMembers: number;
  recentPayments: DashboardRecentPaymentWire[];
  pendingPaymentsList: DashboardDueItemWire[];
  expiringMemberships: DashboardDueItemWire[];
  churnRate: number;
  revenueGrowthPercent: number;
  todayCollection: number;
  frozenMembershipsCount: number;
  totalPTRevenue: number;
}

export interface OverviewMetricsSnapshot {
  totalMembers: number;
  activeMembers: number;
  newMembersThisMonth: number;
  frozenMembershipsCount: number;
  churnedCount: number;
  totalStaff: number;
  activeStaff: number;
  totalProducts: number;
  lowStockCount: number;
  totalInquiries: number;
  newInquiries: number;
  todayAttendance: number;
  trainerPresent: number;
  trainerTotal: number;
  totalPTRevenueMinor: number;
}

export interface OverviewFinanceSnapshot {
  totalRevenueMinor: number;
  monthlyRevenueMinor: number;
  prevMonthRevenueMinor: number;
  todayCollectionMinor: number;
  pendingPaymentsMinor: number;
  revenueChart: DashboardRevenuePoint[];
}

export interface OverviewListsSnapshot {
  memberGrowth: DashboardMonthCountPoint[];
  membersByPlan: Array<{ plan: string; count: number }>;
  membersByStatus: { active: number; pending: number; expired: number };
  recentMembers: DashboardRecentMemberWire[];
  totalRecentMembers: number;
  recentPayments: DashboardRecentPaymentWire[];
  pendingPaymentsList: DashboardDueItemWire[];
  expiringMemberships: DashboardDueItemWire[];
}
