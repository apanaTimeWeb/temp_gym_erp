/**
 * Canonical URL route and 1:1 backend endpoint configuration for audit_compliance_dashboard.
 */
export const SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES = {
  MAIN: '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard',
  GLOBAL_AUDIT_OVERVIEW: '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview',
  GYMS_DIRECTORY: '/frontend_superadmin/superadmin_gyms/gyms_directory',
} as const;

export const SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_API = {
  BASE: '/api/v1/superadmin/compliance',
} as const;
