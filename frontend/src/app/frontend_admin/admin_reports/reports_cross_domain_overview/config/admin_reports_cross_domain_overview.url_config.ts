// RESPONSIBILITY: Centralizes internal routes and 1:1 owned API endpoints for reports_cross_domain_overview (Rule 11).
// DATA FLOW: sub-module components/hooks/APIs → admin_reports_cross_domain_overview.url_config.ts → canonical routes & 1:1 backend URLs.

export const ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_ROUTES = {
  root: '/frontend_admin/admin_reports/reports_cross_domain_overview' as const,
  reportsRoot: '/frontend_admin/admin_reports' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  gymsComparison: '/frontend_admin/admin_gyms/gyms_comparison' as const,
  dataExport: '/frontend_admin/admin_data_export' as const,
  branchDirectorySearch: (branchName: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(branchName)}` as const,
  attendance: '/frontend_admin/admin_attendance/attendance_reports' as const,
  salesMembershipGrowth: '/frontend_admin/admin_sales/sales_membership_growth_report' as const,
  salesMembership: '/frontend_admin/admin_sales/sales_membership_report' as const,
  financeProfitLoss: '/frontend_admin/admin_finance/finance_profit_and_loss_report' as const,
  financeRevenue: '/frontend_admin/admin_finance/finance_revenue_report' as const,
  financePayroll: '/frontend_admin/admin_finance/finance_payroll_report' as const,
} as const;

export const ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API = {
  overview: '/api/v1/admin/reports/cross-domain/overview' as const,
} as const;
