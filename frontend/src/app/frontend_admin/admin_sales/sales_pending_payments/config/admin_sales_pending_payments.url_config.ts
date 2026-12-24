// RESPONSIBILITY: Canonical routes and pending-payment API endpoint owned by this leaf.
export const ADMIN_SALES_PENDING_PAYMENTS_ROUTES = {
  root: '/frontend_admin/admin_sales/sales_pending_payments',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  memberDirectorySearch: (search: string) => `/frontend_admin/admin_members/members_directory?search=${encodeURIComponent(search)}`,
} as const;

export const ADMIN_SALES_PENDING_PAYMENTS_API = {
  pendingPayments: '/api/v1/admin/sales/pending-payments',
} as const;
