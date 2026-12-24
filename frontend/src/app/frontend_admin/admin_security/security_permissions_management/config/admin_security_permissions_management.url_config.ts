// RESPONSIBILITY: Centralizes canonical routes and API endpoints owned by security_permissions_management.
// DATA FLOW: leaf route/components → admin_security_permissions_management.url_config.ts → internal route constants or backend API URLs.

/** Keep server-provided IDs within one route segment; dot-only or empty values are rejected. */
function encodeSecurityPermissionsManagementPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_ROUTES = {
  root: '/frontend_admin/admin_security/security_permissions_management',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  staffManagementSearch: (search: string) => `/frontend_admin/admin_hr/hr_staff_management?search=${encodeURIComponent(search)}`,
} as const;

export const ADMIN_SECURITY_PERMISSIONS_MANAGEMENT_API = {
  permissions: '/api/v1/admin/permissions',
  overrides: '/api/v1/admin/permissions/overrides',
  staff: (staffId: string) => `/api/v1/admin/permissions/${encodeSecurityPermissionsManagementPathSegment(staffId)}`,
  reset: (staffId: string) => `/api/v1/admin/permissions/${encodeSecurityPermissionsManagementPathSegment(staffId)}/reset`,
} as const;
