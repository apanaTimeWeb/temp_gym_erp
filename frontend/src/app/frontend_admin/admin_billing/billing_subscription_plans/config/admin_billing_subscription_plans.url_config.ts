// RESPONSIBILITY: Strict 1:1 route and endpoint constants for billing_subscription_plans (FCR-104 — 2 owned endpoints).
// DATA FLOW: leaf route/components -> url_config -> internal routes or canonical /api/v1/admin/subscriptions/* APIs.

export const ADMIN_SUBSCRIPTIONS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_subscription_plans',
  overview: '/frontend_admin/admin_billing/billing_subscriptions_overview',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  salesEmail: 'mailto:sales@gymsmart.in',
} as const;

export const ADMIN_SUBSCRIPTIONS_API = {
  plans: '/api/v1/admin/subscriptions/fetchPlans',
  upgradePlan: '/api/v1/admin/subscriptions/upgradePlan',
} as const;
