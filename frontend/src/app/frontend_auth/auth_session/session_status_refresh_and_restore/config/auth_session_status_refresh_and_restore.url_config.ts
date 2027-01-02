/**
 * RESPONSIBILITY: Centralizes session-status and refresh routes and API endpoints (Web Frontend Rule 11).
 * CONTRACT CHANGE NOTE: Strictly owned 1:1 by session_status_refresh_and_restore; sibling auth endpoints are forbidden here.
 * DATA FLOW: Route handlers, redirect utils, and test harnesses -> AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_* -> destinations.
 */
export const AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_ROUTES = {
  ADMIN_DASHBOARD: '/frontend_admin/admin_dashboard',
  MANAGER_DASHBOARD: '/frontend_manager/manager_dashboard',
  TRAINER_DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  MEMBER_DASHBOARD: '/frontend_member/member_dashboard/dashboard_overview',
  SUPERADMIN_DASHBOARD: '/frontend_superadmin/superadmin_dashboard',
} as const;

export const AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API = {
  PROXY_REFRESH: '/frontend_auth/auth/refresh',
  PROXY_TOKEN: '/frontend_auth/auth/token',
  PROXY_SWITCH_CONTEXT: '/frontend_auth/auth/switch_context',
  PROXY_SET_COOKIE: '/frontend_auth/auth/set_cookie',
  PROXY_SET_COOKIE_ALIAS: '/frontend_auth/auth/set-cookie',
  BACKEND_REFRESH: '/api/v1/auth/refresh',
  BACKEND_ME: '/api/v1/auth/me',
  BACKEND_SWITCH_CONTEXT: '/api/v1/auth/switch-context',
} as const;
