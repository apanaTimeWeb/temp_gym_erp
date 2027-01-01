// RESPONSIBILITY: Owns internal routes and only the payroll report backend contract for this leaf.
// DATA FLOW: feature route/API client → this local URL contract → canonical internal route or owning backend endpoint

export const ADMIN_FINANCE_PAYROLL_REPORT_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_payroll_report',
  base: '/frontend_admin/admin_finance',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  branchesDirectory: '/frontend_admin/admin_gyms/gyms_branches_directory',
} as const;

export const ADMIN_FINANCE_PAYROLL_REPORT_API = {
  branchReference: '/api/v1/admin/reports/payroll/branch-references',
  payroll: '/api/v1/admin/reports/payroll',
  export: '/api/v1/admin/data-export/requests',
} as const;
