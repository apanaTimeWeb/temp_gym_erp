// RESPONSIBILITY: Local constants, 3-part event/error codes, and limits for system-ops-migrations (Rules 6, 50).
// FLOW: Exceptions, services, and repositories -> SUPERADMIN_MIGRATIONS_*.

/** Structured 3-part domain error codes for migration rollout exceptions. */
export const SUPERADMIN_MIGRATIONS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'MIGRATIONS.AUTH.REQUIRED',
  NO_ACTIVE_TENANTS: 'MIGRATIONS.ROLLOUT.NO_ACTIVE_TENANTS',
  ALREADY_QUEUED: 'MIGRATIONS.ROLLOUT.ALREADY_QUEUED',
} as const);

/** Authoritative 3-part outbox event emitted atomically with queued rollout runs (Rule 50). */
export const SUPERADMIN_MIGRATIONS_EVENTS = Object.freeze({
  TRIGGERED: 'SUPERADMIN.MIGRATION.TRIGGERED',
} as const);

/** Immutable audit entity type matching MASTER_DB table name. */
export const MIGRATIONS_AUDIT_ENTITY_TYPE = 'platform_tenant_migration_runs';

/** Strict target-version syntax matching FE isValidMigrationTargetVersion() and varchar(32). */
export const MIGRATION_TARGET_VERSION_PATTERN = /^v?\d+(?:\.\d+){1,2}$/;

/** Bounded pagination and field limits. */
export const MIGRATIONS_LIMITS = Object.freeze({
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  MAX_VERSION_LENGTH: 32,
  MAX_ERROR_SUMMARY_LENGTH: 200,
} as const);
