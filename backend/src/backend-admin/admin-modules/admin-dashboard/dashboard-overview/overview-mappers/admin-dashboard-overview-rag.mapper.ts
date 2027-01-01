// RESPONSIBILITY: Local self-contained Markdown RAG projection mapper for GET /api/v1/admin/dashboard/fetchDashboardStats?format=rag (Rule 117 & Gate 13).
// FLOW: QueryService -> formatDashboardStatsAsRag() -> text/markdown response.

import type { DashboardStatsView } from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-types/admin-dashboard-overview.types';

/** Renders token-optimized dashboard KPI summary with zero global helper dependencies. */
export function formatDashboardStatsAsRag(view: DashboardStatsView): string {
  const lines = [
    `# Admin Dashboard Overview (${view.currency})`,
    '',
    `- Members: ${view.activeMembers} active / ${view.totalMembers} total (+${view.newMembersThisMonth} new)`,
    `- Revenue (Minor): ${view.monthlyRevenueMinor} period / ${view.totalRevenueMinor} all-time`,
    `- Expenses (Minor, APPROVED only): ${view.totalExpensesMinor}`,
    `- Net Profit (Minor): ${view.netProfitMinor}`,
    `- Pending Payments (Minor): ${view.pendingPaymentsMinor}`,
    `- ARPM (Minor): ${view.arpmMinor}`,
    `- Staff: ${view.activeStaff} active / ${view.totalStaff} total`,
    `- Store Inventory: ${view.totalProducts} products (${view.lowStockCount} low stock)`,
    `- Inquiries: ${view.totalInquiriesOpen} open / ${view.totalInquiries} total (${view.newInquiries} new)`,
    `- Retention / Cancellation: ${view.retentionRate}% / ${view.cancellationRate}%`,
    `- Attendance: ${view.todayAttendance} today / ${view.avgAttendance} avg`,
    `- Expiring This Week: ${view.expiringThisWeek} | Renewals Pending: ${view.renewalsPending}`,
    `- Branch Leaderboard Rows: ${view.branchLeaderboard.length}`,
    `- Active Alerts: ${view.systemAlerts.length}`,
  ];
  return lines.join('\n');
}
