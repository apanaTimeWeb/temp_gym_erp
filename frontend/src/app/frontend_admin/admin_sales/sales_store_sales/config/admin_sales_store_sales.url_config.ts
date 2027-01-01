// RESPONSIBILITY: Canonical routes and API endpoints owned by Store Sales.
export const ADMIN_SALES_STORE_SALES_ROUTES = {
  root: '/frontend_admin/admin_sales/sales_store_sales',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
} as const;

export const ADMIN_SALES_STORE_SALES_API = {
  storeOrders: '/api/v1/admin/sales/store-orders',
  storeSummary: '/api/v1/admin/sales/store-summary',
} as const;
