// RESPONSIBILITY: Raw aggregate row interfaces and frozen wire contract for system-ops-overview (Rules 28, 89).
// FLOW: ReadRepository -> Domain/Mapper -> QueryService -> QueryController -> FE Zod schema.

import type {
  SystemOpsBackupStatus,
  SystemOpsHealthStatus,
  SystemOpsMigrationStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-constants/superadmin-overview.enums';

/** Raw SQL backup aggregate row from MASTER_DB.platform_backups. */
export interface RawBackupSummaryRow {
  readonly last_backup_at: Date | string | null;
  readonly failed_recent: number;
}

/** Frozen FE SuperadminSystemOpsSummarySchema wire payload. */
export interface SystemOpsSummaryWire {
  readonly infrastructureStatus: SystemOpsHealthStatus;
  readonly pendingJobs: number;
  readonly lastBackupAt: string | null;
  readonly backupStatus: SystemOpsBackupStatus;
  readonly migrationStatus: SystemOpsMigrationStatus;
}
