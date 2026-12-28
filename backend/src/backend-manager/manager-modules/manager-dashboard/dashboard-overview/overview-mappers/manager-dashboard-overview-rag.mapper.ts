// RESPONSIBILITY: Local zero-dependency Markdown RAG formatter for dashboard overview KPIs (Rule 117).
// FLOW: ResponseInterceptor (?format=rag) -> mapDashboardOverviewToRag() -> text/markdown; charset=utf-8.

import type { ManagerDashboardOverviewStatsWire } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-types/manager-dashboard-overview.types';

/** Formats dashboard overview metrics concisely without leaking member contact PII. */
export function mapDashboardOverviewToRag(stats: ManagerDashboardOverviewStatsWire): string {
  return [
    '# Manager Dashboard Overview',
    '',
    `- Members: ${stats.activeMembers} active / ${stats.totalMembers} total (${stats.newMembersThisMonth} new this month, ${stats.frozenMembershipsCount} frozen)`,
    `- Net Revenue (minor units): Total ${stats.totalRevenue}, Monthly ${stats.monthlyRevenue}, Today ${stats.todayCollection}, PT ${stats.totalPTRevenue}`,
    `- Pending Payments (minor units): ${stats.pendingPayments}`,
    `- Staff: ${stats.activeStaff}/${stats.totalStaff} active | Trainer Attendance: ${stats.trainerAttendance.present}/${stats.trainerAttendance.total}`,
    `- Today Attendance: ${stats.todayAttendance} | Inquiries: ${stats.newInquiries} new / ${stats.totalInquiries} total`,
    `- Store Products: ${stats.totalProducts} (${stats.lowStockCount} low stock)`,
    `- Churn Rate: ${stats.churnRate}% | Revenue Growth: ${stats.revenueGrowthPercent}%`,
  ].join('\n');
}
