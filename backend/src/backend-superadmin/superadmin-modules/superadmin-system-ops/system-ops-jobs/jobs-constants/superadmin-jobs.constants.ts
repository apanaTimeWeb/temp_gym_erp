// RESPONSIBILITY: Local constants, audit action names, error codes, and limits for system-ops-jobs (Rules 6, 50).
// FLOW: Exceptions, services, and repositories -> SUPERADMIN_JOBS_*.

/** Structured 3-part domain error codes for background-job exceptions. */
export const SUPERADMIN_JOBS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'JOBS.AUTH.REQUIRED',
  NOT_FOUND: 'JOBS.JOB.NOT_FOUND',
  INVALID_STATE: 'JOBS.JOB.INVALID_STATE',
} as const);

/** Sentinel marker stored in events_outbox.last_error when a PENDING job is cancelled (zero core enum DDL). */
export const JOBS_CANCELLED_SENTINEL = 'CANCELLED_BY_SUPERADMIN';

/** Immutable audit action names (no self-referential outbox emission on events_outbox management). */
export const JOBS_AUDIT_ACTIONS = Object.freeze({
  RETRY_ALL: 'SUPERADMIN.JOB.RETRY_ALL',
  RETRY_ONE: 'SUPERADMIN.JOB.RETRY_ONE',
  CANCEL_ONE: 'SUPERADMIN.JOB.CANCEL_ONE',
  DELETE_ONE: 'SUPERADMIN.JOB.DELETE_ONE',
  CLEAR_COMPLETED: 'SUPERADMIN.JOB.CLEAR_COMPLETED',
  BULK_RETRY: 'SUPERADMIN.JOB.BULK_RETRY',
  BULK_DELETE: 'SUPERADMIN.JOB.BULK_DELETE',
} as const);

/** Immutable audit entity type matching MASTER_DB table name. */
export const JOBS_AUDIT_ENTITY_TYPE = 'events_outbox';

/** Bounded validation and query limits. */
export const JOBS_LIMITS = Object.freeze({
  DEFAULT_PAGE_SIZE: 10,
  MAX_PAGE_SIZE: 100,
  MAX_BULK_IDS: 100,
  MAX_QUEUE_LENGTH: 64,
  MAX_RECENT_FAILURES: 10,
} as const);
