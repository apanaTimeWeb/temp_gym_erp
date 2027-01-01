/**
 * RESPONSIBILITY: Centralizes Logout-only routes and API endpoints (Web Frontend Rule 11).
 * CONTRACT CHANGE NOTE: Strictly owned 1:1 by logout_session_termination; sibling auth endpoints are forbidden here.
 * DATA FLOW: Route handler and test harness -> AUTH_LOGOUT_SESSION_TERMINATION_API -> concrete logout destinations.
 */
export const AUTH_LOGOUT_SESSION_TERMINATION_ROUTES = {} as const;

export const AUTH_LOGOUT_SESSION_TERMINATION_API = {
  PROXY_LOGOUT: '/frontend_auth/auth/logout',
  BACKEND_LOGOUT: '/api/v1/auth/logout',
} as const;
