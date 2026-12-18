// RESPONSIBILITY: Centralizes route and endpoint constants for plans_catalog; URL literals are strict 1:1 module-owned.
// DATA FLOW: leaf route/components → admin_billing_plans_catalog.url_config.ts → internal route constants or backend API URLs.

/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminBillingPlansCatalogPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_PLANS_ROUTES = {
  root: '/frontend_admin/admin_billing/billing_plans_catalog' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
} as const;

export const ADMIN_PLANS_API = {
  getAll: '/admin/plans/fetchAllPlans' as const,
  getOneContract: '/admin/plans/fetchPlanById' as const,
  create: '/admin/plans/createPlan' as const,
  updateContract: '/admin/plans/updatePlan' as const,
  deleteContract: '/admin/plans/deletePlan' as const,
  getOne: (id: string) => `/admin/plans/${encodeAdminBillingPlansCatalogPathSegment(id)}` as const,
  update: (id: string) => `/admin/plans/${encodeAdminBillingPlansCatalogPathSegment(id)}` as const,
  delete: (id: string) => `/admin/plans/${encodeAdminBillingPlansCatalogPathSegment(id)}` as const,
} as const;
