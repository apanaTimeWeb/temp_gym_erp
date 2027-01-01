// RESPONSIBILITY: Centralizes route and endpoint constants for gyms_comparison.
// DATA FLOW: leaf route/components → admin_gyms_comparison.url_config.ts → internal route constants.

export const ADMIN_GYMS_COMPARISON_ROUTES = {
  root: '/frontend_admin/admin_gyms/gyms_comparison' as const,
  branchesDirectory: '/frontend_admin/admin_gyms/gyms_branches_directory' as const,
  branchSearch: (search: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(search)}` as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
} as const;

export const ADMIN_GYMS_COMPARISON_API = {
  base: '/api/v1/admin/gyms/comparison' as const,
} as const;
