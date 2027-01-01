// RESPONSIBILITY: Centralizes internal routes and 1:1 owned API endpoints for sales_membership_report (Rule 11).
// DATA FLOW: sub-module components/hooks/APIs → admin_sales_membership_report.url_config.ts → canonical routes & 1:1 backend URLs.

export const ADMIN_SALES_MEMBERSHIP_REPORT_ROUTES = {
  root: '/frontend_admin/admin_sales/sales_membership_report' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  planCatalogSearch: (planName: string) =>
    `/frontend_admin/admin_billing/billing_plans_catalog?search=${encodeURIComponent(planName)}` as const,
} as const;

export const ADMIN_SALES_MEMBERSHIP_REPORT_API = {
  membershipReport: '/api/v1/admin/sales/membership-report' as const,
} as const;
