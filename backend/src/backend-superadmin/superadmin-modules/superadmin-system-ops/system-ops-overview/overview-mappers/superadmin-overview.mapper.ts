// RESPONSIBILITY: JSON wire mapper normalizing raw summary timestamps to strict ISO-8601 UTC (Rules 75, 89).
// FLOW: QueryService -> SuperadminOverviewMapper -> ApiSuccess payload.

import type { SystemOpsSummaryWire } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-types/superadmin-overview.types';

/** Converts nullable DB timestamp into strict ISO-8601 string or null. */
export function toNullableIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}

/** Mapper producing frozen FE SuperadminSystemOpsSummarySchema wire payloads. */
export const SuperadminOverviewMapper = {
  /** Returns normalized summary object with zero fabricated metrics. */
  toSummaryWire(summary: SystemOpsSummaryWire): SystemOpsSummaryWire {
    return {
      infrastructureStatus: summary.infrastructureStatus,
      pendingJobs: Math.max(0, Math.trunc(summary.pendingJobs)),
      lastBackupAt: toNullableIso(summary.lastBackupAt),
      backupStatus: summary.backupStatus,
      migrationStatus: summary.migrationStatus,
    };
  },
};
