// RESPONSIBILITY: Centralizes route and endpoint constants for communication_notices_and_announcements; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components -> admin_communication_notices_and_announcements.url_config.ts -> internal route constants or existing backend API URLs.

/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminCommunicationNoticesAndAnnouncementsPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

// ─── Internal Navigation Routes ────────────────────────────────────────────
export const ADMIN_ANNOUNCEMENTS_ROUTES = {
  root: '/frontend_admin/admin_communication/communication_notices_and_announcements',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  gymBranchDirectory: (search: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(search)}`,
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_ANNOUNCEMENTS_API = {
  base: '/api/v1/admin/announcements',
  kpis: '/api/v1/admin/announcements/kpis',
  branches: '/api/v1/admin/announcements/branches',
  detail: (id: string) => `/api/v1/admin/announcements/${encodeAdminCommunicationNoticesAndAnnouncementsPathSegment(id)}`,
  pin: (id: string) => `/api/v1/admin/announcements/${encodeAdminCommunicationNoticesAndAnnouncementsPathSegment(id)}/pin`,
} as const;
