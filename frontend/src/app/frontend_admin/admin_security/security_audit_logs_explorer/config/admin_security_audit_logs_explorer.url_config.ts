// RESPONSIBILITY: Centralizes canonical routes and API endpoints owned by security_audit_logs_explorer.
// DATA FLOW: leaf route/components → admin_security_audit_logs_explorer.url_config.ts → internal route constants or existing backend API URLs.

/** Fail closed for empty/reserved path IDs: browsers normalize dot segments before fetch. */
function encodeAdminSecurityAuditLogsExplorerPathSegment(id: string): string {
  if (!id || !id.trim() || id === '.' || id === '..') throw new TypeError('Invalid path identifier');
  return encodeURIComponent(id);
}

export const ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_ROUTES = {
  root: '/frontend_admin/admin_security/security_audit_logs_explorer',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  staffDirectorySearch: (search: string) => `/frontend_admin/admin_hr/hr_staff_management?search=${encodeURIComponent(search)}`,
  branchDirectorySearch: (search: string) => `/frontend_admin/admin_gyms/gyms_branches_directory?search=${encodeURIComponent(search)}`,
} as const;

export const ADMIN_SECURITY_AUDIT_LOGS_EXPLORER_API = {
  base: '/api/v1/admin/audit-logs',
  detail: (id: string) => `/api/v1/admin/audit-logs/${encodeAdminSecurityAuditLogsExplorerPathSegment(id)}`,
  kpis: '/api/v1/admin/audit-logs/kpis',
  actors: '/api/v1/admin/audit-logs/actors',
  export: '/api/v1/admin/data-export/requests',
} as const;
