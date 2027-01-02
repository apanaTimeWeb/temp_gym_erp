/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeSuperadminGymsPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

const SUPERADMIN_GYMS_PHYSICAL_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_gyms',
  DIRECTORY_LEAF: '/frontend_superadmin/superadmin_gyms/gyms_directory',
  DETAIL_LEAF: (gymId: string) => `/frontend_superadmin/superadmin_gyms/gyms_detail/${encodeSuperadminGymsPathSegment(gymId)}`,
} as const;
const SUPERADMIN_GYMS_PUBLIC_ROUTES = {
  MAIN: '/superadmin/gyms',
  ADD: '/superadmin/gyms/add',
  DETAIL: (gymId: string) => `/superadmin/gyms/${encodeSuperadminGymsPathSegment(gymId)}`,
} as const;
/** Feature-owned navigation and frozen wire endpoints. Only these two contracts are exported. */
export const SUPERADMIN_GYMS_DIRECTORY_ROUTES = {
  ...({
  ...SUPERADMIN_GYMS_PUBLIC_ROUTES,
  /** Domain-root URL kept for external compatibility; internal links use canonical leaf routes. */
  MAIN: SUPERADMIN_GYMS_PHYSICAL_ROUTES.MAIN,
  DIRECTORY_LEAF: SUPERADMIN_GYMS_PHYSICAL_ROUTES.DIRECTORY_LEAF,
  DETAIL_LEAF: SUPERADMIN_GYMS_PHYSICAL_ROUTES.DETAIL_LEAF,
  /** Canonical screen-level navigation factory. The old query-only detail route is never emitted. */
  VIEW: (view: 'list' | 'add' | 'detail', gymId?: string) => {
    if (view === 'add') return `${SUPERADMIN_GYMS_PHYSICAL_ROUTES.DIRECTORY_LEAF}?view=add`;
    if (view === 'detail' && gymId) return SUPERADMIN_GYMS_PHYSICAL_ROUTES.DETAIL_LEAF(gymId);
    return SUPERADMIN_GYMS_PHYSICAL_ROUTES.DIRECTORY_LEAF;
  },
  BILLING_PLANS: '/frontend_superadmin/superadmin_billing/billing_plans_management',
  BILLING_INVOICES: '/frontend_superadmin/superadmin_billing/billing_invoices_management',
  ADMIN_DASHBOARD: '/frontend_admin/admin_dashboard/dashboard_overview',
} as const),

} as const;
export const SUPERADMIN_GYMS_DIRECTORY_API = {
  ...({
  BASE: '/api/v1/superadmin/gyms',
  BY_ID: (gymId: string) => `/api/v1/superadmin/gyms/${encodeSuperadminGymsPathSegment(gymId)}`,
  STATUS: (gymId: string) => `/api/v1/superadmin/gyms/${encodeSuperadminGymsPathSegment(gymId)}/status`,
  IMPERSONATE_GYM: (gymId: string) => `/api/v1/superadmin/gyms/${encodeSuperadminGymsPathSegment(gymId)}/impersonate`,
  EMAIL_OWNER: (gymId: string) => `/api/v1/superadmin/gyms/${encodeSuperadminGymsPathSegment(gymId)}/email`,
  EXPORT: '/api/v1/superadmin/gyms/export',
  STATS: '/api/v1/superadmin/gyms/stats',
  PROVISION: '/api/v1/superadmin/gyms/provision',
  SUBSCRIPTION_PLANS: '/api/v1/superadmin/gyms/plans',
  GHOST_LOGIN: {
    EXIT_GHOST_LOGIN_PROXY: '/api/v1/auth/exit-ghost-login',
  },
  BUSINESS_CONTROLS: { BACKEND_API: { BASE: '/api/v1/superadmin/gyms/business-controls' } },
} as const),

} as const;
