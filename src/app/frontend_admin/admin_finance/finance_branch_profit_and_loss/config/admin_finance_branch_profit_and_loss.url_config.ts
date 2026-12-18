// RESPONSIBILITY: Centralizes route and endpoint constants for finance_branch_profit_and_loss; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_finance_branch_profit_and_loss.url_config.ts → internal route constants or existing backend API URLs.

// ─── Internal Navigation Routes ────────────────────────────────────────────
export const ADMIN_FINANCE_PNL_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_branch_profit_and_loss',
  dashboardFallback: '/frontend_admin/admin_dashboard/dashboard_overview',
  gymBranchDirectory: (search: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(search)}`,
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_FINANCE_PNL_API = {
  list: '/frontend_admin/admin_finance_performance/admin_finance/admin_finance_pnl',
} as const;
