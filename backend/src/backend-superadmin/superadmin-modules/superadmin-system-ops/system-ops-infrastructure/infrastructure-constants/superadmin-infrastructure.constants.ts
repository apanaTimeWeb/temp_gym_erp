// RESPONSIBILITY: Local error codes and probe limits for system-ops-infrastructure (Rules 6, 50).
// FLOW: Exceptions, services, and repositories -> SUPERADMIN_INFRASTRUCTURE_*.

/** Structured 3-part domain error codes for infrastructure exceptions. */
export const SUPERADMIN_INFRASTRUCTURE_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'INFRASTRUCTURE.AUTH.REQUIRED',
} as const);

/** Operational limits protecting health probes and Prometheus aggregation. */
export const INFRASTRUCTURE_LIMITS = Object.freeze({
  DEGRADED_MEMORY_THRESHOLD_PCT: 90,
  MAX_ENDPOINT_ROWS: 20,
  MAX_INCIDENT_ROWS: 20,
  INCIDENT_WINDOW_HOURS: 24,
} as const);
