/** Canonical URL contracts for the autonomous Superadmin Invoices Management sub-module. */
export const SUPERADMIN_BILLING_INVOICES_MANAGEMENT_ROUTES = {
  MAIN: "/frontend_superadmin/superadmin_billing/billing_invoices_management",
  CROSS_LINK_GYMS_DETAIL: "/frontend_superadmin/superadmin_gyms/gyms_detail",
  CROSS_LINK_BILLING_PLANS: "/frontend_superadmin/superadmin_billing/billing_plans_management",
} as const;

export const SUPERADMIN_BILLING_INVOICES_MANAGEMENT_API = {
  BASE: '/api/v1/superadmin/saas-billing/invoices',
  MANUAL_PAYMENT: '/api/v1/superadmin/saas-billing/invoices/manual-payment',
  TENANTS: '/api/v1/superadmin/saas-billing/invoices/tenants',
  DOWNLOAD: (invoiceId: string) => `/api/v1/superadmin/saas-billing/invoices/${encodeURIComponent(invoiceId)}/download`,
  EXPORT: '/api/v1/superadmin/saas-billing/invoices/export',
  RESEND: (invoiceId: string) => `/api/v1/superadmin/saas-billing/invoices/${encodeURIComponent(invoiceId)}/resend`,
  RECOVERY_CENTER: { BACKEND_API: { BASE: '/api/v1/superadmin/saas-billing/invoices/recovery-center' } },
} as const;

