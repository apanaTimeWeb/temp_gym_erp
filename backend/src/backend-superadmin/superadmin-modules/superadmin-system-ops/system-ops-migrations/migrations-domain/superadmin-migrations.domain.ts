// RESPONSIBILITY: Pure domain helpers for migration status projection, descriptions, and error sanitization (Rules 52, 75).
// FLOW: Mappers, repositories, and services -> superadmin-migrations.domain.ts (zero Nest/DB imports).

import { MIGRATIONS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.constants';
import {
  MigrationFilterStatus,
  MigrationWireStatus,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.enums';
import { TenantMigrationRunStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/platform-tenant-migration-run.entity';

/** Projects DB plat_mig_run_status_enum onto frozen FE MigrationStatusSchema values. */
export function mapRunStatusToWire(status: TenantMigrationRunStatus): MigrationWireStatus {
  if (status === TenantMigrationRunStatus.RUNNING) return MigrationWireStatus.IN_PROGRESS;
  if (status === TenantMigrationRunStatus.SUCCEEDED) return MigrationWireStatus.COMPLETED;
  if (status === TenantMigrationRunStatus.FAILED) return MigrationWireStatus.FAILED;
  return MigrationWireStatus.PENDING;
}

/** Maps optional FE filter query status onto DB enum value (null means empty/unbacked rollback filter). */
export function mapFilterStatusToDb(
  filter: MigrationFilterStatus | undefined,
): TenantMigrationRunStatus | 'ALL' | 'NONE' {
  if (!filter || filter === MigrationFilterStatus.ALL) return 'ALL';
  if (filter === MigrationFilterStatus.PENDING) return TenantMigrationRunStatus.PENDING;
  if (filter === MigrationFilterStatus.IN_PROGRESS) return TenantMigrationRunStatus.RUNNING;
  if (filter === MigrationFilterStatus.COMPLETED || filter === MigrationFilterStatus.SUCCESS) {
    return TenantMigrationRunStatus.SUCCEEDED;
  }
  if (filter === MigrationFilterStatus.FAILED) return TenantMigrationRunStatus.FAILED;
  // No rollback execution enum/worker exists in platform_tenant_migration_runs — return empty honestly.
  return 'NONE';
}

/** Builds a factual human-readable rollout description from DB version fields. */
export function buildMigrationDescription(fromVersion: string | null, toVersion: string): string {
  return fromVersion
    ? `Schema rollout from ${fromVersion} to ${toVersion}`
    : `Schema rollout to ${toVersion}`;
}

/** Keeps failure summaries single-line and bounded to prevent stack-trace or secret leaks (Rule 52). */
export function sanitizeMigrationErrorSummary(raw: string | null): string | null {
  if (!raw) return null;
  const firstLine = raw.split(/\r?\n/)[0]?.trim() ?? '';
  return firstLine ? firstLine.slice(0, MIGRATIONS_LIMITS.MAX_ERROR_SUMMARY_LENGTH) : null;
}
