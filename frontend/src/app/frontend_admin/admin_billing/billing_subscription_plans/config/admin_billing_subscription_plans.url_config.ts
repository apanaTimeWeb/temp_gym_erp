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
  subscription: '/admin/subscriptions/fetchSubscription',
  plans: '/admin/subscriptions/fetchPlans',
  invoices: '/admin/subscriptions/fetchInvoices',
  paymentMethods: '/admin/subscriptions/fetchPaymentMethods',
  kpis: '/admin/subscriptions/fetchKPIs',
  upgradePlan: '/admin/subscriptions/upgradePlan',
  toggleAutoRenew: '/admin/subscriptions/toggleAutoRenew',
  setDefaultPaymentMethod: '/admin/subscriptions/setDefaultPaymentMethod',
  removePaymentMethod: '/admin/subscriptions/removePaymentMethod',
} as const;
