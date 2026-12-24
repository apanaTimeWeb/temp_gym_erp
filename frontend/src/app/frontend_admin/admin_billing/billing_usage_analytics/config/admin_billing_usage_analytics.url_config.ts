// RESPONSIBILITY: Centralizes route and endpoint constants for usage_analytics; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components -> admin_billing_usage_analytics.url_config.ts -> internal route constants or existing backend API URLs.

// ─── Internal Navigation Routes ────────────────────────────────────────────
export const ADMIN_USAGE_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_usage_analytics',
  subscriptions: '/frontend_admin/admin_billing/billing_subscriptions_overview',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_USAGE_API = {
  myUsage: '/api/v1/admin/usage',
  upgradeRequest: '/api/v1/admin/usage/upgrade-request',
} as const;
