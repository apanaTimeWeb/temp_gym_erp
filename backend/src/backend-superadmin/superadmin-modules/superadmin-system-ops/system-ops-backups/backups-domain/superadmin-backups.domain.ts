// RESPONSIBILITY: Pure domain helpers for cron validation, status mapping, byte conversion, and health bands (Rules 75, 89).
// FLOW: DTOs, Services, Mappers, and Repositories -> superadmin-backups.domain.ts (zero Nest/DB imports).

import { BACKUPS_DEFAULTS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';
import {
  BackupHealthStatus,
  BackupWireStatus,
  PlatformBackupStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';

const CRON_FIELD_RANGES: readonly (readonly [number, number])[] = [
  [0, 59],
  [0, 23],
  [1, 31],
  [1, 12],
  [0, 7],
];

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Validates the 5-field numeric cron subset matching FE SuperadminBackupsScheduleInputSchema. */
export function isValidBackupCronExpression(expression: string): boolean {
  const fields = expression.trim().split(/\s+/);
  if (fields.length !== 5) return false;

  return fields.every((field, fieldIndex) => {
    if (!field || !/^[0-9*/,-]+$/.test(field)) return false;
    const bounds = CRON_FIELD_RANGES[fieldIndex];
    if (!bounds) return false;
    const [minimum, maximum] = bounds;
    return field.split(',').every((part) => {
      if (!part) return false;
      const [base, step, ...extra] = part.split('/');
      if (extra.length > 0) return false;
      if (step !== undefined && (!/^\d+$/.test(step) || Number(step) < 1)) return false;
      if (!base) return false;
      if (base === '*') return true;
      if (base.includes('-')) {
        const range = base.split('-');
        if (range.length !== 2 || !range.every((val) => /^\d+$/.test(val))) return false;
        const start = Number(range[0]);
        const end = Number(range[1]);
        return start >= minimum && end <= maximum && start <= end;
      }
      if (!/^\d+$/.test(base)) return false;
      const value = Number(base);
      return value >= minimum && value <= maximum;
    });
  });
}

/** Projects persistent DB backup status onto the frozen FE BackupRecordSchema status enum. */
export function mapDbBackupStatusToWire(status: PlatformBackupStatus): BackupWireStatus {
  if (status === PlatformBackupStatus.COMPLETED) return BackupWireStatus.SUCCESS;
  if (status === PlatformBackupStatus.FAILED) return BackupWireStatus.FAILED;
  return BackupWireStatus.IN_PROGRESS;
}

/** Maps FE status filter values back to persistent plat_backup_status_enum literals. */
export function mapWireStatusToDbStatuses(status: BackupWireStatus): PlatformBackupStatus[] {
  if (status === BackupWireStatus.SUCCESS) return [PlatformBackupStatus.COMPLETED];
  if (status === BackupWireStatus.FAILED) return [PlatformBackupStatus.FAILED];
  return [PlatformBackupStatus.PENDING, PlatformBackupStatus.RUNNING];
}

/** Escapes LIKE wildcards so literal %, _, and backslash characters match safely. */
export function escapeBackupLikePattern(raw: string): string {
  return raw.replaceAll('\\', '\\\\').replaceAll('%', '\\%').replaceAll('_', '\\_');
}

/** Converts BIGINT byte strings into rounded MB numbers without precision crashes. */
export function bytesToMegabytes(sizeBytes: string | number | null): number {
  const numeric = Number(sizeBytes ?? 0);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.round((numeric / (1024 * 1024)) * 10) / 10;
}

/** Formats BIGINT byte strings into compact human-readable size labels for the health endpoint. */
export function formatBackupSizeLabel(sizeBytes: string | number | null): string {
  const numeric = Number(sizeBytes ?? 0);
  if (!Number.isFinite(numeric) || numeric <= 0) return '0 MB';
  const gb = numeric / (1024 * 1024 * 1024);
  if (gb >= 1) return `${Math.round(gb * 10) / 10} GB`;
  const mb = numeric / (1024 * 1024);
  if (mb >= 1) return `${Math.round(mb * 10) / 10} MB`;
  return `${Math.round(numeric / 1024)} KB`;
}

/** Computes elapsed whole hours between a backup timestamp and reference time. */
export function computeBackupAgeHours(value: Date | string | null, now = new Date()): number {
  if (!value) return 0;
  const dt = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(dt.getTime())) return 0;
  return Math.max(0, Math.round((now.getTime() - dt.getTime()) / (60 * 60 * 1000)));
}

/** Classifies a tenant gym's backup posture honestly from latest status and age. */
export function computeBackupHealthStatus(
  latestStatus: PlatformBackupStatus | null,
  ageHours: number,
  hasBackup: boolean,
): BackupHealthStatus {
  if (!hasBackup || latestStatus === PlatformBackupStatus.FAILED) return BackupHealthStatus.FAILED;
  if (ageHours > BACKUPS_DEFAULTS.WARNING_MAX_AGE_HOURS) return BackupHealthStatus.FAILED;
  if (ageHours > BACKUPS_DEFAULTS.HEALTHY_MAX_AGE_HOURS) return BackupHealthStatus.WARNING;
  if (
    latestStatus === PlatformBackupStatus.PENDING ||
    latestStatus === PlatformBackupStatus.RUNNING
  ) {
    return BackupHealthStatus.WARNING;
  }
  return BackupHealthStatus.HEALTHY;
}

/** Returns true strictly when value is a canonical UUID string. */
export function isUuidValue(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}
