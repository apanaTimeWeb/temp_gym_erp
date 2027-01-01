// RESPONSIBILITY: Centralizes route and endpoint constants for finance_summary; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_finance_summary.url_config.ts → internal route constants or existing backend API URLs.

// admin_finance_url_config.ts
// Owned by: frontend_admin/admin_finance feature module
// URL strings only; no business logic and no hardcoded URLs in callers.
//
// ─── Internal Navigation Routes ────────────────────────────────────────────
/** Keep server-provided IDs within one route segment; dot-only values are
 * reserved by URL normalization and must never become parent paths. */
function encodeFinanceSummaryPathSegment(id: string): string {
  if (id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_FINANCE_SUMMARY_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_summary' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  payments: '/frontend_admin/admin_finance/finance_payments' as const,
  planRevenueAnalytics: '/frontend_admin/admin_finance/finance_plan_revenue_analytics' as const,
  expenses: '/frontend_admin/admin_finance/finance_expenses' as const,
  branchProfitAndLoss: '/frontend_admin/admin_finance/finance_branch_profit_and_loss' as const,
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_FINANCE_SUMMARY_API = {
  payments: '/api/v1/admin/finance/payments/fetchPayments' as const,
  expenses: '/api/v1/admin/finance/expenses/fetchExpenses' as const,
  summary: '/api/v1/admin/finance/summary' as const,
  paymentsByMember: (memberId: string) => `/api/v1/admin/finance/payments/member/${encodeFinanceSummaryPathSegment(memberId)}` as const,
} as const;
