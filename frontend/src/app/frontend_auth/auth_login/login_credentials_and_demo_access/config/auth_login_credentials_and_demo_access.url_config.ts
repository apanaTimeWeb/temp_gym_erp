/**
 * RESPONSIBILITY: Centralizes Login-only routes, dashboard redirect targets, and API endpoints.
 * CONTRACT CHANGE NOTE: Strictly owned by login_credentials_and_demo_access (Web Frontend Rule 11).
 * DATA FLOW: Login UI, API client, and route handlers -> AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_* -> concrete destinations.
 */
export const AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_ROUTES = {
  LOGIN: '/frontend_auth/auth/login',
  LANDING: '/frontend_public/public_landing',
  ADMIN_DASHBOARD: '/frontend_admin/admin_dashboard/dashboard_overview',
  MANAGER_DASHBOARD: '/frontend_manager/manager_dashboard/dashboard_overview',
  TRAINER_DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
  MEMBER_DASHBOARD: '/frontend_member/member_dashboard/dashboard_overview',
  SUPERADMIN_DASHBOARD: '/frontend_superadmin/superadmin_dashboard',
} as const;

export const AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_API = {
  PROXY_SESSION: '/frontend_auth/auth/session',
  PROXY_DEMO_LOGIN: '/frontend_auth/auth/demo_login',
  PROXY_DEMO_LOGIN_ALIAS: '/frontend_auth/auth/demo-login',
  BACKEND_LOGIN: '/api/v1/auth/login',
  BACKEND_ME: '/api/v1/auth/me',
} as const;
