// RESPONSIBILITY: Centralizes route and endpoint constants for subscriptions_plans; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components -> admin_billing_subscription_plans.url_config.ts -> internal route constants or existing backend API URLs.

// ─── Internal Navigation Routes ────────────────────────────────────────────
export const ADMIN_SUBSCRIPTIONS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_subscription_plans',
  overview: '/frontend_admin/admin_billing/billing_subscriptions_overview',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  salesEmail: 'mailto:sales@gymsmart.in',
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_SUBSCRIPTIONS_API = {
  subscription: '/api/v1/admin/subscriptions/fetchSubscription',
  plans: '/api/v1/admin/subscriptions/fetchPlans',
  invoices: '/api/v1/admin/subscriptions/fetchInvoices',
  paymentMethods: '/api/v1/admin/subscriptions/fetchPaymentMethods',
  kpis: '/api/v1/admin/subscriptions/fetchKPIs',
  upgradePlan: '/api/v1/admin/subscriptions/upgradePlan',
  toggleAutoRenew: '/api/v1/admin/subscriptions/toggleAutoRenew',
  setDefaultPaymentMethod: '/api/v1/admin/subscriptions/setDefaultPaymentMethod',
  removePaymentMethod: '/api/v1/admin/subscriptions/removePaymentMethod',
} as const;
