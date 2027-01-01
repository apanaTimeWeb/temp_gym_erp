// RESPONSIBILITY: Centralizes route and endpoint constants for members_directory; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_members_directory.url_config.ts → internal route constants or existing backend API URLs.

// admin_members_url_config.ts
// Owned by: frontend_admin/admin_members feature module
// URL strings only; no business logic and no hardcoded URLs in callers.
//
// ─── Internal Navigation Routes ────────────────────────────────────────────
/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminMembersDirectoryPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_MEMBERS_DIRECTORY_ROUTES = {
  root: '/frontend_admin/admin_members/members_directory',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  detail: (memberId: string) =>
    `/frontend_admin/admin_members/members_directory?memberId=${encodeURIComponent(memberId)}`,
  blacklistList: '/frontend_admin/admin_members/members_blacklist_management',
  blacklistSearch: (name: string) =>
    `/frontend_admin/admin_members/members_blacklist_management?search=${encodeURIComponent(name)}`,
  blacklistAdd: (member: { id: string; name: string; phone?: string; email?: string }) =>
    `/frontend_admin/admin_members/members_blacklist_management?action=add&memberId=${encodeURIComponent(member.id)}&memberName=${encodeURIComponent(member.name)}&memberPhone=${encodeURIComponent(member.phone || '')}&memberEmail=${encodeURIComponent(member.email || '')}`,
  pendingPayments: '/frontend_admin/admin_sales/sales_pending_payments',
  pendingPaymentsSearch: (name: string) =>
    `/frontend_admin/admin_sales/sales_pending_payments?search=${encodeURIComponent(name)}`,
  branchDirectorySearch: (branchName: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(branchName)}`,
  staffManagementSearch: (trainerName: string) =>
    `/frontend_admin/admin_hr/hr_staff_management?search=${encodeURIComponent(trainerName)}`,
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_MEMBERS_DIRECTORY_API = {
  branchReference: '/api/v1/admin/branches/fetchBranches',
  summary: '/api/v1/admin/members/summary',
  list: '/api/v1/admin/members/list',
  detail: (memberId: string) => `/api/v1/admin/members/${encodeAdminMembersDirectoryPathSegment(memberId)}`,
  export: '/api/v1/admin/members/export',
} as const;
