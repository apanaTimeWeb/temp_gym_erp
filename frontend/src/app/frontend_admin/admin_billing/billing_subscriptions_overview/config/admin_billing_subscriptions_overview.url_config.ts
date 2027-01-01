// RESPONSIBILITY: Strict 1:1 route and endpoint constants for billing_subscriptions_overview (FCR-108 — 3 owned endpoints).
// DATA FLOW: leaf route/components -> url_config -> internal routes or canonical /api/v1/admin/subscriptions/* APIs.

export const ADMIN_SUBSCRIPTIONS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_subscriptions_overview' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
} as const;

export const ADMIN_SUBSCRIPTIONS_API = {
  subscription: '/api/v1/admin/subscriptions/fetchSubscription' as const,
  kpis: '/api/v1/admin/subscriptions/fetchKPIs' as const,
  toggleAutoRenew: '/api/v1/admin/subscriptions/toggleAutoRenew' as const,
} as const;
