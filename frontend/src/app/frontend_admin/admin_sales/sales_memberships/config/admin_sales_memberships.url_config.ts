// RESPONSIBILITY: Centralizes internal routes and 1:1 owned API endpoints for sales_memberships (Rule 11).
// DATA FLOW: sub-module components/hooks/APIs → admin_sales_memberships.url_config.ts → canonical routes & 1:1 backend URLs.

export const ADMIN_SALES_MEMBERSHIPS_ROUTES = {
  root: '/frontend_admin/admin_sales/sales_memberships' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  memberDirectorySearch: (search: string) =>
    `/frontend_admin/admin_members/members_directory?search=${encodeURIComponent(search)}` as const,
  pendingPaymentsSearch: (search: string) =>
    `/frontend_admin/admin_sales/sales_pending_payments?search=${encodeURIComponent(search)}` as const,
} as const;

export const ADMIN_SALES_MEMBERSHIPS_API = {
  allMemberships: '/api/v1/admin/sales/all-memberships' as const,
} as const;
