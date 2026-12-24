// RESPONSIBILITY: Centralizes route and endpoint constants for subscriptions_overview; strict 1:1 module ownership.
// DATA FLOW: leaf route/components → admin_billing_subscriptions_overview.url_config.ts → internal route constants or backend API URLs.

export const ADMIN_SUBSCRIPTIONS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_subscriptions_overview' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
} as const;

export const ADMIN_SUBSCRIPTIONS_API = {
  subscription: '/api/v1/admin/subscriptions/fetchSubscription' as const,
  plans: '/api/v1/admin/subscriptions/fetchPlans' as const,
  invoices: '/api/v1/admin/subscriptions/fetchInvoices' as const,
  paymentMethods: '/api/v1/admin/subscriptions/fetchPaymentMethods' as const,
  kpis: '/api/v1/admin/subscriptions/fetchKPIs' as const,
  upgradePlan: '/api/v1/admin/subscriptions/upgradePlan' as const,
  toggleAutoRenew: '/api/v1/admin/subscriptions/toggleAutoRenew' as const,
  setDefaultPaymentMethod: '/api/v1/admin/subscriptions/setDefaultPaymentMethod' as const,
  removePaymentMethod: '/api/v1/admin/subscriptions/removePaymentMethod' as const,
} as const;
