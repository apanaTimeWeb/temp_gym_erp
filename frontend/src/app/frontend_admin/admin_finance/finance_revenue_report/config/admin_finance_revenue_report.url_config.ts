// RESPONSIBILITY: Owns internal routes and only the revenue report backend contract for this leaf.
// DATA FLOW: feature route/API client → this local URL contract → canonical internal route or owning backend endpoint

export const ADMIN_FINANCE_REVENUE_REPORT_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_revenue_report',
  base: '/frontend_admin/admin_finance',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  branchesDirectory: '/frontend_admin/admin_gyms/gyms_branches_directory',
} as const;

export const ADMIN_FINANCE_REVENUE_REPORT_API = {
  branchReference: '/admin/branches/fetchBranches',
  revenue: '/admin/reports/revenue',
  export: '/admin/reports/export',
} as const;
