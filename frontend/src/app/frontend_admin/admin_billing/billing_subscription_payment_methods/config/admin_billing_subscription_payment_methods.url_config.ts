// RESPONSIBILITY: Strict 1:1 route and endpoint constants for billing_subscription_payment_methods (FCR-036 — 3 owned endpoints).
// DATA FLOW: leaf route/components -> url_config -> internal routes or canonical /api/v1/admin/subscriptions/* APIs.

export const ADMIN_SUBSCRIPTIONS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_subscription_payment_methods',
  overview: '/frontend_admin/admin_billing/billing_subscriptions_overview',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
} as const;

export const ADMIN_SUBSCRIPTIONS_API = {
  paymentMethods: '/api/v1/admin/subscriptions/fetchPaymentMethods',
  addPaymentMethod: '/api/v1/admin/subscriptions/addPaymentMethod',
  setDefaultPaymentMethod: '/api/v1/admin/subscriptions/setDefaultPaymentMethod',
  removePaymentMethod: '/api/v1/admin/subscriptions/removePaymentMethod',
} as const;
