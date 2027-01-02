// RESPONSIBILITY: Centralizes route and endpoint constants strictly owned by finance_expenses.
// DATA FLOW: leaf route/components → admin_finance_expenses.url_config.ts → internal route constants or owning backend API URLs.

function encodeFinanceExpensesPathSegment(id: string): string {
  if (id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_FINANCE_EXPENSES_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_expenses',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  gymBranchDirectory: '/frontend_admin/admin_gyms/gyms_branches_directory',
} as const;

export const ADMIN_FINANCE_EXPENSES_API = {
  expenses: '/api/v1/admin/finance/expenses/fetchExpenses',
  approve: (id: string) => `/api/v1/admin/finance/expenses/${encodeFinanceExpensesPathSegment(id)}/approve`,
  reject: (id: string) => `/api/v1/admin/finance/expenses/${encodeFinanceExpensesPathSegment(id)}/reject`,
  summary: '/api/v1/admin/finance/summary',
} as const;
