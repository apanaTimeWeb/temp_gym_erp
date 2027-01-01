// RESPONSIBILITY: Raw DB row interfaces and frozen wire response types for system-ops-backups (Rules 28, 89).
// FLOW: Repositories -> Domain/Mappers -> Services -> Controllers -> FE Zod schemas.

import type {
  BackupHealthStatus,
  BackupWireStatus,
  PlatformBackupRestoreStatus,
  PlatformBackupStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';
import type { HttpStatus } from '@nestjs/common';

/** Raw SQL row returned by platform_backups JOIN platform_gyms. */
export interface RawBackupRow {
  readonly id: string;
  readonly gym_id: string | null;
  readonly gym_name: string | null;
  readonly db_name: string | null;
  readonly database_name: string | null;
  readonly object_key: string;
  readonly storage_ready: boolean;
  readonly status: PlatformBackupStatus;
  readonly size_bytes: string;
  readonly completed_at: Date | string | null;
  readonly created_at: Date | string;
}

/** Raw SQL row returned by platform_backup_schedules. */
export interface RawBackupScheduleRow {
  readonly id: string;
  readonly cron_expr: string;
  readonly retention_days: number;
  readonly is_enabled: boolean;
  readonly updated_at: Date | string;
}

/** Raw SQL row aggregating latest backup per active tenant gym. */
export interface RawTenantBackupHealthRow {
  readonly gym_id: string;
  readonly gym_name: string;
  readonly last_backup_at: Date | string | null;
  readonly size_bytes: string | null;
  readonly latest_status: PlatformBackupStatus | null;
}

/** Raw SQL row returned by platform_backup_restore_runs. */
export interface RawRestoreRunRow {
  readonly id: string;
  readonly scope: string;
  readonly duration_minutes: number;
  readonly status: PlatformBackupRestoreStatus;
  readonly completed_at: Date | string | null;
  readonly created_at: Date | string;
}

/** Frozen FE BackupRecordSchema wire payload. */
export interface BackupRecordWire {
  readonly id: string;
  readonly tenantName: string;
  readonly databaseName: string;
  readonly sizeMB: number;
  readonly status: BackupWireStatus;
  readonly timestamp: string;
}

/** Frozen FE SuperadminSystemOpsBackupsScheduleSchema wire payload. */
export interface BackupScheduleWire {
  readonly cronExpression: string;
  readonly retentionDays: number;
  readonly updatedAt: string;
}

/** Frozen FE SuperadminBackupsV1DataSchema wire payload. */
export interface BackupHealthWire {
  readonly summary: {
    readonly healthy: number;
    readonly warning: number;
    readonly failed: number;
    readonly lastRestoreTest: string;
    readonly restoreTestStatus: string;
    readonly recoveryPointTarget: string;
    readonly recoveryTimeTarget: string;
  };
  readonly tenants: Array<{
    readonly gym: string;
    readonly lastBackup: string;
    readonly size: string;
    readonly ageHours: number;
    readonly status: BackupHealthStatus;
  }>;
  readonly restoreHistory: Array<{
    readonly date: string;
    readonly scope: string;
    readonly durationMinutes: number;
    readonly status: PlatformBackupRestoreStatus;
  }>;
}

/** Frozen FE SuperadminBackupDownloadDataSchema wire payload. */
export interface BackupDownloadWire {
  readonly downloadUrl: string;
}

/** Canonical server pagination metadata (Rule 94). */
export interface BackupsPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

/** Canonical envelope wrapper returned by idempotent backup mutations. */
export interface IdempotentBackupResult<T> {
  readonly statusCode: HttpStatus;
  readonly replayed: boolean;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
