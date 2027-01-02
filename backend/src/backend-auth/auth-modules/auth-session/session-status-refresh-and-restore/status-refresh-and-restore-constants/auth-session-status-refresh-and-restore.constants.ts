// RESPONSIBILITY: Local constants, events, and error codes for session-status-refresh-and-restore (Rules 5, 0A.2 #7, 52, 64).
// FLOW: Session controllers/services/repositories -> local constants -> zero sibling imports.

/** Local event constants aggregated into src/core/event-registry.constants.ts (Rule 0A.2 #7). */
export const AUTH_SESSION_EVENTS = {
  REFRESHED: 'AUTH.SESSION.REFRESHED',
  CONTEXT_SWITCHED: 'AUTH.SESSION.CONTEXT_SWITCHED',
  REUSE_DETECTED: 'AUTH.REFRESH.REUSE_DETECTED',
  REVOKED: 'AUTH.SESSION.REVOKED',
} as const;

/** Local error codes matching frontend AuthErrorConstants.CODE 1:1 (Rule 64). */
export const AUTH_SESSION_ERROR_CODES = {
  REFRESH_MISSING: 'AUTH.REFRESH.MISSING_TOKEN',
  REFRESH_REJECTED: 'AUTH.REFRESH.REJECTED',
  SET_COOKIE_RETIRED: 'AUTH.SESSION.SET_COOKIE_RETIRED',
  USER_NOT_FOUND: 'AUTH.TOKEN.INVALID',
  CONTEXT_FORBIDDEN: 'AUTH.CONTEXT.FORBIDDEN',
  CONTEXT_EMPTY: 'AUTH.CONTEXT.INVALID_REQUEST',
} as const;
