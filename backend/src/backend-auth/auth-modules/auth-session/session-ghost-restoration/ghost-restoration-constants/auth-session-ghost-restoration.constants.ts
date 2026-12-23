// RESPONSIBILITY: Owns sub-module constants, error codes, and event names for session-ghost-restoration (Rules 50, 64, 81).
// FLOW: Ghost controller/orchestrator/exceptions -> AUTH_GHOST_* constants.

/** Local durable event name reserved for ghost session restoration once impersonation lands in Wave 2 (Rule 50). */
export const AUTH_GHOST_EVENTS = {
  SESSION_RESTORED: 'AUTH.GHOST_SESSION.RESTORED',
} as const;

/** Local error codes matching Rule 64 and frontend AuthSessionGhostRestorationErrorConstants. */
export const AUTH_GHOST_ERROR_CODES = {
  IDEMPOTENCY_REQUIRED: 'IDEMPOTENCY.KEY.REQUIRED',
  IDEMPOTENCY_INVALID: 'IDEMPOTENCY.KEY.INVALID',
  NO_ORIGINAL_SESSION: 'AUTH.GHOST_RESTORE.NO_ORIGINAL_SESSION',
} as const;

/** Canonical user-facing response messages matching frontend AuthSessionGhostRestorationResponseMessages. */
export const AUTH_GHOST_MESSAGES = {
  GHOST_RESTORED_STUB:
    'Ghost-session restoration acknowledged (cookie swap owned by web BFF until Wave 2 impersonation audit lands).',
} as const;
