// RESPONSIBILITY: Local event names, error codes, limits, and defaults for system-ops-backups (Rules 6, 50).
// FLOW: Domain, services, exceptions, and repositories -> SUPERADMIN_BACKUPS_*.

/** Outbox event names registered centrally in EVENT_REGISTRY.SUPERADMIN. */
export const SUPERADMIN_BACKUPS_EVENTS = Object.freeze({
  SCHEDULE_UPDATED: 'SUPERADMIN.BACKUP_SCHEDULE.UPDATED',
  TRIGGERED: 'SUPERADMIN.BACKUP.TRIGGERED',
  RESTORE_REQUESTED: 'SUPERADMIN.BACKUP.RESTORE_REQUESTED',
} as const);

/** Structured 3-part domain error codes for system-ops-backups exceptions. */
export const SUPERADMIN_BACKUPS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'BACKUPS.AUTH.REQUIRED',
  SNAPSHOT_NOT_FOUND: 'BACKUPS.SNAPSHOT.NOT_FOUND',
  ARTIFACT_NOT_AVAILABLE: 'BACKUPS.ARTIFACT.NOT_AVAILABLE',
  RESTORE_NOT_READY: 'BACKUPS.RESTORE.SNAPSHOT_NOT_READY',
  INVALID_CRON: 'BACKUPS.SCHEDULE.INVALID_CRON',
} as const);

/** Immutable audit entity types matching MASTER_DB table names. */
export const BACKUPS_AUDIT_ENTITY = Object.freeze({
  BACKUP: 'platform_backups',
  SCHEDULE: 'platform_backup_schedules',
  RESTORE_RUN: 'platform_backup_restore_runs',
} as const);

/** Operational defaults, RPO/RTO targets, and health age thresholds. */
export const BACKUPS_DEFAULTS = Object.freeze({
  MASTER_DB_LABEL: 'MASTER_DB',
  GLOBAL_SCHEDULE_NAME: 'Global Automated Backup',
  CRON_EXPRESSION: '0 2 * * *',
  RETENTION_DAYS: 30,
  RECOVERY_POINT_TARGET: '24 hours',
  RECOVERY_TIME_TARGET: '4 hours',
  HEALTHY_MAX_AGE_HOURS: 24,
  WARNING_MAX_AGE_HOURS: 48,
  MIN_RETENTION_DAYS: 1,
  MAX_RETENTION_DAYS: 365,
  MAX_PAGE_SIZE: 100,
  DEFAULT_PAGE_SIZE: 10,
  MAX_SEARCH_LENGTH: 120,
  MAX_RESTORE_HISTORY_ROWS: 20,
  MAX_HEALTH_GYM_ROWS: 200,
} as const);
