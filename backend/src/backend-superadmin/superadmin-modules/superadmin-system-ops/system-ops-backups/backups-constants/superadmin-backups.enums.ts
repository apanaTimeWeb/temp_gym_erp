// RESPONSIBILITY: Authoritative enums for system-ops-backups DB columns and wire contracts (Rule 95).
// FLOW: Entities, DTOs, domain helpers, mappers, and migrations -> superadmin-backups.enums.ts.

/** Persistent status enum stored on MASTER_DB.platform_backups.status (`plat_backup_status_enum`). */
export enum PlatformBackupStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

/** Persistent status enum stored on MASTER_DB.platform_backup_restore_runs.status (`plat_backup_restore_status_enum`). */
export enum PlatformBackupRestoreStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  PASSED = 'PASSED',
  FAILED = 'FAILED',
}

/** Wire status values frozen by FE BackupRecordSchema. */
export enum BackupWireStatus {
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  IN_PROGRESS = 'IN_PROGRESS',
}

/** Health band values rendered by the backups health contract. */
export enum BackupHealthStatus {
  HEALTHY = 'HEALTHY',
  WARNING = 'WARNING',
  FAILED = 'FAILED',
}
