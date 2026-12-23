// RESPONSIBILITY: JSON wire mappers translating MASTER_DB backup rows to frozen FE contracts (Rules 75, 89).
// FLOW: QueryService/Orchestrator -> SuperadminBackupsMapper -> ApiSuccess payloads.

import { BACKUPS_DEFAULTS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';
import { BackupHealthStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';
import {
  bytesToMegabytes,
  computeBackupAgeHours,
  computeBackupHealthStatus,
  formatBackupSizeLabel,
  mapDbBackupStatusToWire,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-domain/superadmin-backups.domain';

import type {
  BackupHealthWire,
  BackupRecordWire,
  BackupScheduleWire,
  RawBackupRow,
  RawBackupScheduleRow,
  RawRestoreRunRow,
  RawTenantBackupHealthRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';

function toIsoString(value: Date | string | null | undefined): string {
  if (!value) return '';
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? '' : dt.toISOString();
}

function toDateOnly(value: Date | string | null | undefined): string {
  const iso = toIsoString(value);
  return iso ? iso.slice(0, 10) : '';
}

/** Projects raw backup database rows into frozen FE wire shapes. */
export const SuperadminBackupsMapper = {
  /** Maps one platform_backups row (with optional LEFT JOIN platform_gyms) to BackupRecordWire. */
  toBackupWire(row: RawBackupRow): BackupRecordWire {
    const isGlobal = row.gym_id === null;
    const tenantName = isGlobal ? 'Platform Master' : (row.gym_name ?? 'Unknown Tenant');
    const databaseName = isGlobal
      ? (row.database_name ?? BACKUPS_DEFAULTS.MASTER_DB_LABEL)
      : (row.db_name ?? row.database_name ?? 'unknown_tenant_db');

    return {
      id: row.id,
      tenantName,
      databaseName,
      sizeMB: bytesToMegabytes(row.size_bytes),
      status: mapDbBackupStatusToWire(row.status),
      timestamp: toIsoString(row.completed_at ?? row.created_at),
    };
  },

  /** Maps one platform_backup_schedules row (or defaults when none persisted) to BackupScheduleWire. */
  toScheduleWire(row: RawBackupScheduleRow | null): BackupScheduleWire {
    if (!row) {
      return {
        cronExpression: BACKUPS_DEFAULTS.CRON_EXPRESSION,
        retentionDays: BACKUPS_DEFAULTS.RETENTION_DAYS,
        updatedAt: '',
      };
    }
    return {
      cronExpression: row.cron_expr,
      retentionDays: Number(row.retention_days),
      updatedAt: toIsoString(row.updated_at),
    };
  },

  /** Maps active gym backup posture and restore history rows to BackupHealthWire. */
  toHealthWire(
    tenants: readonly RawTenantBackupHealthRow[],
    restoreRuns: readonly RawRestoreRunRow[],
    now = new Date(),
  ): BackupHealthWire {
    let healthy = 0;
    let warning = 0;
    let failed = 0;

    const mappedTenants = tenants.map((row) => {
      const hasBackup = row.last_backup_at !== null;
      const ageHours = computeBackupAgeHours(row.last_backup_at, now);
      const status = computeBackupHealthStatus(row.latest_status, ageHours, hasBackup);
      if (status === BackupHealthStatus.HEALTHY) healthy += 1;
      else if (status === BackupHealthStatus.WARNING) warning += 1;
      else failed += 1;
      return {
        gym: row.gym_name,
        lastBackup: toIsoString(row.last_backup_at),
        size: formatBackupSizeLabel(row.size_bytes),
        ageHours,
        status,
      };
    });

    const latestRestore = restoreRuns[0];
    return {
      summary: {
        healthy,
        warning,
        failed,
        lastRestoreTest: latestRestore
          ? toDateOnly(latestRestore.completed_at ?? latestRestore.created_at)
          : '',
        restoreTestStatus: latestRestore ? latestRestore.status : 'NOT_RUN',
        recoveryPointTarget: BACKUPS_DEFAULTS.RECOVERY_POINT_TARGET,
        recoveryTimeTarget: BACKUPS_DEFAULTS.RECOVERY_TIME_TARGET,
      },
      tenants: mappedTenants,
      restoreHistory: restoreRuns.map((run) => ({
        date: toDateOnly(run.completed_at ?? run.created_at),
        scope: run.scope,
        durationMinutes: Number(run.duration_minutes),
        status: run.status,
      })),
    };
  },
};
