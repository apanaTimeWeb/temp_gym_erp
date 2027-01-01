// RESPONSIBILITY: Centralizes route and endpoint constants for billing_subscription_invoices; strict 1:1 module ownership.
// DATA FLOW: leaf route/components → admin_billing_subscription_invoices.url_config.ts → internal route constants or backend API URLs.

export const ADMIN_SUBSCRIPTIONS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_subscription_invoices' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  plans: '/frontend_admin/admin_billing/billing_subscription_plans' as const,
} as const;

export const ADMIN_SUBSCRIPTIONS_API = {
  invoices: '/api/v1/admin/subscriptions/fetchInvoices' as const,
} as const;
