// RESPONSIBILITY: Centralizes route and endpoint constants strictly owned by finance_payments.
// DATA FLOW: leaf route/components → admin_finance_payments.url_config.ts → internal route constants or owning backend API URLs.

function encodeFinancePaymentsPathSegment(id: string): string {
  if (id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_FINANCE_PAYMENTS_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_payments',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  memberDirectory: '/frontend_admin/admin_members/members_directory',
} as const;

export const ADMIN_FINANCE_PAYMENTS_API = {
  paymentsBase: '/api/v1/admin/finance/payments',
  payments: '/api/v1/admin/finance/payments/fetchPayments',
  options: '/api/v1/admin/finance/payments/options',
  refund: (paymentId: string) => `/api/v1/admin/finance/payments/${encodeFinancePaymentsPathSegment(paymentId)}/refund`,
  summary: '/api/v1/admin/finance/summary',
  paymentsByMember: (memberId: string) => `/api/v1/admin/finance/payments/member/${encodeFinancePaymentsPathSegment(memberId)}`,
} as const;
