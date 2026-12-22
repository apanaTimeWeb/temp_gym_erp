// RESPONSIBILITY: Centralizes route and endpoint constants for gym_health_alerts_monitoring; URL literals are evidence-derived and API endpoints remain unchanged.
// DATA FLOW: leaf route/components → admin_gyms_health_alerts_monitoring.url_config.ts → internal route constants or existing backend API URLs.

// admin_gym_health_alerts_url_config.ts
// Owned by: frontend_admin/admin_gym_health_alerts feature module
// URL strings only; no business logic and no hardcoded URLs in callers.
//
// ─── Internal Navigation Routes ────────────────────────────────────────────
/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminGymsHealthAlertsMonitoringPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_GYMS_HEALTH_ALERTS_MONITORING_ROUTES = {
  root: '/frontend_admin/admin_gyms/gyms_health_alerts_monitoring' as const,
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview' as const,
  branchesDirectory: '/frontend_admin/admin_gyms/gyms_branches_directory' as const,
  branchSearch: (search: string) =>
    `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(search)}` as const,
  members: '/frontend_admin/admin_members/members_directory' as const,
  finance: '/frontend_admin/admin_finance/finance_summary' as const,
  hr: '/frontend_admin/admin_hr/hr_staff_management' as const,
  attendance: '/frontend_admin/admin_attendance/attendance_dashboard' as const,
} as const;

// ─── Backend API Endpoints ─────────────────────────────────────────────────
export const ADMIN_GYMS_HEALTH_ALERTS_MONITORING_API = {
  alerts: '/frontend_admin/admin_gyms/gyms_health_alerts_monitoring' as const,
  summary: '/admin/gym-health-alerts/summary' as const,
  dismiss: (id: string) => `/admin/gym-health-alerts/${encodeAdminGymsHealthAlertsMonitoringPathSegment(id)}/dismiss` as const,
} as const;
