// RESPONSIBILITY: Declares verified routes and only the API endpoints owned by finance_salary_advance_management.
// DATA FLOW: feature route/API client → this local URL contract → canonical internal route or source-verified backend endpoint.
export const ADMIN_FINANCE_SALARY_ADVANCE_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_salary_advance_management',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
} as const;

export const ADMIN_FINANCE_SALARY_ADVANCE_API = {
  staffBase: '/api/v1/admin/hr/staff',
  summary: '/api/v1/admin/hr/summary',
  advances: '/api/v1/admin/hr/advances',
} as const;
