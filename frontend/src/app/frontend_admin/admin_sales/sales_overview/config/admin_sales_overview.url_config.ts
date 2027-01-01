// RESPONSIBILITY: Centralizes internal routes and 1:1 owned API endpoints for sales_overview (Rule 11).
// DATA FLOW: sub-module components/hooks/APIs → admin_sales_overview.url_config.ts → canonical routes & 1:1 backend URLs.

export const ADMIN_SALES_OVERVIEW_ROUTES = {
  root: '/frontend_admin/admin_sales/sales_overview' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
} as const;

export const ADMIN_SALES_OVERVIEW_API = {
  overview: '/api/v1/admin/sales/overview' as const,
  referralSources: '/api/v1/admin/sales/referral-sources' as const,
} as const;
