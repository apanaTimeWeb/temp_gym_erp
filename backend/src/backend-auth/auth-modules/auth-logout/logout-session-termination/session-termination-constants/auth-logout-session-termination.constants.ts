// RESPONSIBILITY: Owns sub-module constants, error codes, and event names for auth-logout/logout-session-termination (Rules 50, 64).
// FLOW: Repository, orchestrator, exceptions, and specs -> AUTH_LOGOUT_* constants.

/** Local durable event names owned by logout-session-termination (registered in EVENT_REGISTRY — Rule 50). */
export const AUTH_LOGOUT_EVENTS = {
  SESSION_REVOKED: 'AUTH.SESSION.REVOKED',
} as const;

/** Local error codes matching Rule 64 3-part DOMAIN.ENTITY.REASON convention. */
export const AUTH_LOGOUT_ERROR_CODES = {
  IDEMPOTENCY_REQUIRED: 'IDEMPOTENCY.KEY.REQUIRED',
  TOKEN_INVALID: 'AUTH.TOKEN.INVALID',
} as const;

/** Canonical user-facing success message matching frontend AuthLogoutSessionTerminationResponseMessages. */
export const AUTH_LOGOUT_MESSAGES = {
  LOGOUT_SUCCESS: 'Logged out successfully.',
} as const;
