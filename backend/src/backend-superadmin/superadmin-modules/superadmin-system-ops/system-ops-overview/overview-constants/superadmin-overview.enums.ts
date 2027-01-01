// RESPONSIBILITY: Authoritative enums for system-ops-overview summary wire contract (Rule 95).
// FLOW: Domain helpers, mapper, and service -> superadmin-overview.enums.ts.

/** Frozen infrastructure health status values matching FE SuperadminSystemOpsHealthStatusSchema. */
export enum SystemOpsHealthStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  DOWN = 'DOWN',
}

/** Frozen backup summary status values matching FE SuperadminSystemOpsBackupStatusSchema. */
export enum SystemOpsBackupStatus {
  HEALTHY = 'HEALTHY',
  DEGRADED = 'DEGRADED',
  FAILED = 'FAILED',
}

/** Frozen migration summary status values matching FE SuperadminSystemOpsMigrationStatusSchema. */
export enum SystemOpsMigrationStatus {
  UP_TO_DATE = 'UP_TO_DATE',
  PENDING = 'PENDING',
  FAILED = 'FAILED',
}
