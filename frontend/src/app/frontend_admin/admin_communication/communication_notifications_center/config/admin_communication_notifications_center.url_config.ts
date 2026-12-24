// RESPONSIBILITY: Centralizes route and endpoint constants for communication_notifications_center; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_communication_notifications_center.url_config.ts → internal route constants or existing backend API URLs.

/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminCommunicationNotificationsCenterPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

// ─── Internal Navigation Routes ────────────────────────────────────────────
export const ADMIN_NOTIFICATIONS_ROUTES = {
  root: '/frontend_admin/admin_communication/communication_notifications_center',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_NOTIFICATIONS_API = {
  base: '/api/v1/admin/notifications',
  markRead: (id: string) =>
    `/api/v1/admin/notifications/${encodeAdminCommunicationNotificationsCenterPathSegment(id)}/read`,
  markAllRead: '/api/v1/admin/notifications/read-all',
} as const;
