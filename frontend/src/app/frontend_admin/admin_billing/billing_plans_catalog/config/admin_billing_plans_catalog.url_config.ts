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
  getAll: '/api/v1/admin/plans/fetchAllPlans' as const,
  getOneContract: '/api/v1/admin/plans/fetchPlanById' as const,
  create: '/api/v1/admin/plans/createPlan' as const,
  updateContract: '/api/v1/admin/plans/updatePlan' as const,
  deleteContract: '/api/v1/admin/plans/deletePlan' as const,
  getOne: (id: string) => `/api/v1/admin/plans/${encodeAdminBillingPlansCatalogPathSegment(id)}` as const,
  update: (id: string) => `/api/v1/admin/plans/${encodeAdminBillingPlansCatalogPathSegment(id)}` as const,
  delete: (id: string) => `/api/v1/admin/plans/${encodeAdminBillingPlansCatalogPathSegment(id)}` as const,
  changeRequests: '/api/v1/admin/plans/change-requests' as const,
  decideChangeRequest: (id: string) => `/api/v1/admin/plans/change-requests/${encodeAdminBillingPlansCatalogPathSegment(id)}` as const,
} as const;
