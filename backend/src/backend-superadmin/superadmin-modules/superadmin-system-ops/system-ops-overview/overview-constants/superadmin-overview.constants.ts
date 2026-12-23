// RESPONSIBILITY: Local constants, error codes, and staleness thresholds for system-ops-overview (Rules 6, 50).
// FLOW: Exceptions and domain helpers -> SUPERADMIN_OVERVIEW_*.

/** Structured 3-part domain error codes for system-ops-overview exceptions. */
export const SUPERADMIN_OVERVIEW_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'SYSTEM_OPS_OVERVIEW.AUTH.REQUIRED',
} as const);

/** Honest operational freshness threshold before backup summary degrades. */
export const OVERVIEW_THRESHOLDS = Object.freeze({
  BACKUP_STALE_HOURS: 48,
} as const);
