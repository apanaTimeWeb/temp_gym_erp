// RESPONSIBILITY: Centralizes internal routes and 1:1 owned API endpoints for sales_membership_growth_report (Rule 11).
// DATA FLOW: sub-module components/hooks/APIs → admin_sales_membership_growth_report.url_config.ts → canonical routes & 1:1 backend URLs.

export const ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_ROUTES = {
  root: '/frontend_admin/admin_sales/sales_membership_growth_report' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  branchDirectorySearch: (gymName: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(gymName)}` as const,
} as const;

export const ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_API = {
  branchReference: '/api/v1/admin/reports/members/branch-references' as const,
  membership: '/api/v1/admin/reports/members' as const,
  export: '/api/v1/admin/data-export/requests' as const,
} as const;
