// RESPONSIBILITY: Centralizes route and endpoint constants for dashboard_overview; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_dashboard_overview.url_config.ts → internal route constants or existing backend API URLs.

// ─── Internal Navigation Routes ────────────────────────────────────────────
export const ADMIN_DASHBOARD_ROUTES = {
  root: '/frontend_admin/admin_dashboard/dashboard_overview',
  auditLogs: '/frontend_admin/admin_security/security_audit_logs_explorer',
  members: '/frontend_admin/admin_members/members_directory',
  membersActive: '/frontend_admin/admin_members/members_directory?status=active',
  membersExpiringThisWeek: '/frontend_admin/admin_members/members_directory?expiry=this_week',
  attendanceDashboard: '/frontend_admin/admin_attendance/attendance_dashboard',
  financeSummary: '/frontend_admin/admin_finance/finance_summary',
  financeBranchPnl: '/frontend_admin/admin_finance/finance_branch_profit_and_loss',
  salesPendingPayments: '/frontend_admin/admin_sales/sales_pending_payments',
  gymBranchDirectory: (search: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(search)}`,
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_DASHBOARD_API = {
  stats: '/api/v1/admin/dashboard/fetchDashboardStats',
} as const;
