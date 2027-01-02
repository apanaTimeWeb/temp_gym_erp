/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeSuperadminBillingPlansPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

/** Canonical URL contracts for the autonomous Superadmin Plans Management sub-module. */
export const SUPERADMIN_BILLING_PLANS_MANAGEMENT_ROUTES = {
  MAIN: "/frontend_superadmin/superadmin_billing/billing_plans_management",
  CROSS_LINK_GYMS_DIRECTORY: "/frontend_superadmin/superadmin_gyms/gyms_directory",
} as const;

export const SUPERADMIN_BILLING_PLANS_MANAGEMENT_API = {
  BASE: '/api/v1/superadmin/saas-billing/plans',
  BY_ID: (planId: string) => `/api/v1/superadmin/saas-billing/plans/${encodeSuperadminBillingPlansPathSegment(planId)}`,
  ARCHIVE: (planId: string) => `/api/v1/superadmin/saas-billing/plans/${encodeSuperadminBillingPlansPathSegment(planId)}/archive`,
  BUSINESS_CONTROLS: { BACKEND_API: { BASE: '/api/v1/superadmin/saas-billing/plans/business-controls' } },
  UPGRADE_REQUESTS: '/api/v1/superadmin/saas-billing/plans/upgrade-requests',
  APPROVE_UPGRADE_REQUEST: (requestId: string) =>
    `/api/v1/superadmin/saas-billing/plans/upgrade-requests/${encodeSuperadminBillingPlansPathSegment(requestId)}/approve`,
  REJECT_UPGRADE_REQUEST: (requestId: string) =>
    `/api/v1/superadmin/saas-billing/plans/upgrade-requests/${encodeSuperadminBillingPlansPathSegment(requestId)}/reject`,
} as const;

