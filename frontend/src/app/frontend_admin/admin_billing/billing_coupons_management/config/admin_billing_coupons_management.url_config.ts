// RESPONSIBILITY: Centralizes route and endpoint constants for coupons_management; URL literals are evidence-derived and API endpoints remain strictly 1:1 module-owned.
// DATA FLOW: leaf route/components → admin_billing_coupons_management.url_config.ts → internal route constants or backend API URLs.

/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminBillingCouponsManagementPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_COUPONS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_coupons_management' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  gymDirectorySearch: (gymName: string) => `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(gymName)}` as const,
} as const;

export const ADMIN_COUPONS_API = {
  base: '/api/v1/admin/coupons' as const,
  kpis: '/api/v1/admin/coupons/kpis' as const,
  branchReferences: '/api/v1/admin/coupons/branch-references' as const,
  detail: (id: string) => `/api/v1/admin/coupons/${encodeAdminBillingCouponsManagementPathSegment(id)}` as const,
  toggle: (id: string) => `/api/v1/admin/coupons/${encodeAdminBillingCouponsManagementPathSegment(id)}/toggle` as const,
} as const;
