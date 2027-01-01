// RESPONSIBILITY: Centralizes route and endpoint constants for finance_plan_revenue_analytics; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_finance_plan_revenue_analytics.url_config.ts → internal route constants or existing backend API URLs.

/** Canonical route and preserved plan revenue API contract. */
export const ADMIN_FINANCE_PLAN_REVENUE_ANALYTICS_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_plan_revenue_analytics',
  dashboardFallback: '/frontend_admin/admin_dashboard/dashboard_overview',
  plansCatalog: '/frontend_admin/admin_billing/billing_plans_catalog',
} as const;

export const ADMIN_FINANCE_PLAN_REVENUE_ANALYTICS_API = {
  planRevenue: '/api/v1/admin/plans/fetchPlanRevenue',
} as const;
