// RESPONSIBILITY: JSON wire mapper translating platform_tenant_migration_runs rows into frozen FE MigrationLogSchema (Rules 52, 75, 89).
// FLOW: QueryService -> SuperadminMigrationsMapper -> ResponseInterceptor ApiSuccess payload.

import {
  buildMigrationDescription,
  mapRunStatusToWire,
  sanitizeMigrationErrorSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-domain/superadmin-migrations.domain';

import type {
  MigrationLogWire,
  RawMigrationRunRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const dt = value instanceof Date ? value : new Date(value);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString();
}

/** Maps raw tenant migration run rows into frozen FE MigrationLogWire records. */
export const SuperadminMigrationsMapper = {
  /** Converts one DB row + read-only gym name into sanitized wire JSON. */
  toLogWire(row: RawMigrationRunRow): MigrationLogWire {
    const createdAt = toIso(row.created_at) ?? new Date(0).toISOString();
    const appliedAt = toIso(row.finished_at);
    const createdMs = Date.parse(createdAt);
    const finishedMs = appliedAt ? Date.parse(appliedAt) : Number.NaN;
    const durationMs =
      Number.isFinite(createdMs) && Number.isFinite(finishedMs)
        ? Math.max(0, finishedMs - createdMs)
        : null;

    return {
      id: row.id,
      version: row.to_version,
      description: buildMigrationDescription(row.from_version, row.to_version),
      appliedAt,
      status: mapRunStatusToWire(row.status),
      targetTenants: row.gym_name ?? row.gym_id,
      durationMs,
      errorLog: sanitizeMigrationErrorSummary(row.error_summary),
      executedAt: createdAt,
    };
  },
};
