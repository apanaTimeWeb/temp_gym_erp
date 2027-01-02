// RESPONSIBILITY: Centralizes route and endpoint constants strictly owned by finance_payouts_management.
// DATA FLOW: page/navigation/API client → this URL contract → canonical route or owning backend endpoint

function encodeAdminFinancePayoutsManagementPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_PAYOUTS_ROUTES = {
  root: '/frontend_admin/admin_finance/finance_payouts_management',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  gymBranchDirectory: '/frontend_admin/admin_gyms/gyms_branches_directory',
} as const;

export const ADMIN_PAYOUTS_API = {
  base: '/api/v1/admin/payouts',
  pnl: '/api/v1/admin/payouts/pnl',
  kpis: '/api/v1/admin/payouts/kpis',
  detail: (id: string) => `/api/v1/admin/payouts/${encodeAdminFinancePayoutsManagementPathSegment(id)}`,
  settle: (id: string) => `/api/v1/admin/payouts/${encodeAdminFinancePayoutsManagementPathSegment(id)}/settle`,
  reject: (id: string) => `/api/v1/admin/payouts/${encodeAdminFinancePayoutsManagementPathSegment(id)}/reject`,
} as const;
