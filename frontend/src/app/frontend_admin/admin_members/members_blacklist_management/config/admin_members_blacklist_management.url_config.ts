// RESPONSIBILITY: Centralizes route and endpoint constants for blacklist_management; it does not perform navigation or implement transport behavior.
// DATA FLOW: page/navigation/API client → this URL contract → canonical route or request endpoint (admin_blacklist/blacklist_management/config/admin_members_blacklist_management.url_config.ts)

// admin_blacklist_url_config.ts
// Owned by: frontend_admin/admin_blacklist feature module
// URL strings only; no business logic and no hardcoded URLs in callers.
//
// ─── Internal Navigation Routes ────────────────────────────────────────────
/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminMembersBlacklistManagementPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_ROUTES = {
  root: '/frontend_admin/admin_members/members_blacklist_management',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  memberDirectorySearch: (memberName: string) =>
    `/frontend_admin/admin_members/members_directory?search=${encodeURIComponent(memberName)}`,
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_MEMBERS_BLACKLIST_MANAGEMENT_API = {
  base: '/api/v1/admin/blacklist',
  kpis: '/api/v1/admin/blacklist/kpis',
  branchReference: '/api/v1/admin/branches/fetchBranches',
  detail: (id: string) => `/api/v1/admin/blacklist/${encodeAdminMembersBlacklistManagementPathSegment(id)}`,
  remove: (id: string) => `/api/v1/admin/blacklist/${encodeAdminMembersBlacklistManagementPathSegment(id)}/remove`,
  propagate: (id: string) => `/api/v1/admin/blacklist/${encodeAdminMembersBlacklistManagementPathSegment(id)}/propagate`,
} as const;
