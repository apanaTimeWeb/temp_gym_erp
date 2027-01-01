// RESPONSIBILITY: Pure status derivation rules for system-ops-overview summary cards (Rules 75, 113).
// FLOW: QueryService -> superadmin-overview.domain.ts (zero Nest/DB imports).

import { OVERVIEW_THRESHOLDS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-constants/superadmin-overview.constants';
import {
  SystemOpsBackupStatus,
  SystemOpsHealthStatus,
  SystemOpsMigrationStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-constants/superadmin-overview.enums';

/** Computes infrastructure status honestly from live PostgreSQL ping and Redis health state. */
export function resolveInfrastructureStatus(params: {
  readonly dbHealthy: boolean;
  readonly redisEnabled: boolean;
  readonly redisHealthy: boolean;
}): SystemOpsHealthStatus {
  if (!params.dbHealthy) return SystemOpsHealthStatus.DOWN;
  if (!params.redisEnabled || !params.redisHealthy) return SystemOpsHealthStatus.DEGRADED;
  return SystemOpsHealthStatus.HEALTHY;
}

/** Computes backup status honestly from recent failures and completion age. */
export function resolveBackupStatus(params: {
  readonly lastBackupAtIso: string | null;
  readonly failedRecent: number;
  readonly nowMs?: number;
}): SystemOpsBackupStatus {
  if (params.failedRecent > 0) return SystemOpsBackupStatus.FAILED;
  if (!params.lastBackupAtIso) return SystemOpsBackupStatus.DEGRADED;
  const lastMs = Date.parse(params.lastBackupAtIso);
  if (!Number.isFinite(lastMs)) return SystemOpsBackupStatus.DEGRADED;
  const nowMs = params.nowMs ?? Date.now();
  const staleMs = OVERVIEW_THRESHOLDS.BACKUP_STALE_HOURS * 60 * 60 * 1000;
  return nowMs - lastMs > staleMs ? SystemOpsBackupStatus.DEGRADED : SystemOpsBackupStatus.HEALTHY;
}

/** Computes migration status from the latest run status per gym. */
export function resolveMigrationStatus(
  latestStatuses: readonly string[],
): SystemOpsMigrationStatus {
  if (latestStatuses.some((s) => s === 'FAILED')) return SystemOpsMigrationStatus.FAILED;
  if (latestStatuses.some((s) => s === 'PENDING' || s === 'RUNNING')) {
    return SystemOpsMigrationStatus.PENDING;
  }
  return SystemOpsMigrationStatus.UP_TO_DATE;
}
