// RESPONSIBILITY: Centralizes canonical routes and API endpoints strictly owned by settings_management.
// DATA FLOW: page/navigation/API client → this URL contract → canonical route or /admin/settings/* request endpoint

export const ADMIN_SETTINGS_MANAGEMENT_ROUTES = {
  root: '/frontend_admin/admin_settings/settings_management',
  dashboard: '/frontend_admin/admin_dashboard/dashboard_overview',
  securityPermissions: '/frontend_admin/admin_security/security_permissions_management',
} as const;

export const ADMIN_SETTINGS_MANAGEMENT_API = {
  fetchSettings: '/api/v1/admin/settings/fetchSettings',
  updateSettings: '/api/v1/admin/settings/updateSettings',
  rolePermissions: '/api/v1/admin/settings/roles-permissions',
} as const;
