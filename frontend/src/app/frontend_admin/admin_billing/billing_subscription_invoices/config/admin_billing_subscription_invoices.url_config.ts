// RESPONSIBILITY: Centralizes route and endpoint constants for billing_subscription_invoices; strict 1:1 module ownership.
// DATA FLOW: leaf route/components → admin_billing_subscription_invoices.url_config.ts → internal route constants or backend API URLs.

export const ADMIN_SUBSCRIPTIONS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_subscription_invoices' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  plans: '/frontend_admin/admin_billing/billing_subscription_plans' as const,
} as const;

export const ADMIN_SUBSCRIPTIONS_API = {
  subscription: '/admin/subscriptions/fetchSubscription' as const,
  plans: '/admin/subscriptions/fetchPlans' as const,
  invoices: '/admin/subscriptions/fetchInvoices' as const,
  paymentMethods: '/admin/subscriptions/fetchPaymentMethods' as const,
  kpis: '/admin/subscriptions/fetchKPIs' as const,
  upgradePlan: '/admin/subscriptions/upgradePlan' as const,
  toggleAutoRenew: '/admin/subscriptions/toggleAutoRenew' as const,
  setDefaultPaymentMethod: '/admin/subscriptions/setDefaultPaymentMethod' as const,
  removePaymentMethod: '/admin/subscriptions/removePaymentMethod' as const,
} as const;
