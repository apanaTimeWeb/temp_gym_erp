// RESPONSIBILITY: Raw SQL row interfaces and frozen wire contract types for system-ops-migrations (Rules 28, 89).
// FLOW: Repositories -> Mappers -> Services -> Controllers -> FE Zod schemas.

import type { MigrationWireStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.enums';
import type { TenantMigrationRunStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-repositories/platform-tenant-migration-run.entity';
import type { HttpStatus } from '@nestjs/common';

/** Raw SQL row returned by platform_tenant_migration_runs LEFT JOIN platform_gyms. */
export interface RawMigrationRunRow {
  readonly id: string;
  readonly gym_id: string;
  readonly gym_name: string | null;
  readonly from_version: string | null;
  readonly to_version: string;
  readonly status: TenantMigrationRunStatus;
  readonly error_summary: string | null;
  readonly created_at: Date | string;
  readonly finished_at: Date | string | null;
}

/** Read-only active gym target row with latest succeeded schema version. */
export interface ActiveTenantMigrationTarget {
  readonly gym_id: string;
  readonly latest_version: string | null;
}

/** Frozen FE MigrationLogSchema wire payload. */
export interface MigrationLogWire {
  readonly id: string;
  readonly version: string;
  readonly description: string;
  readonly appliedAt: string | null;
  readonly status: MigrationWireStatus;
  readonly targetTenants: string;
  readonly durationMs: number | null;
  readonly errorLog: string | null;
  readonly executedAt: string;
}

/** Frozen FE MigrationTriggerResponseSchema wire payload. */
export interface MigrationTriggerWire {
  readonly id: string;
  readonly version: string;
  readonly status: MigrationWireStatus;
}

/** Canonical server pagination metadata (Rule 94). */
export interface MigrationsPaginationMeta {
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly hasNextPage: boolean;
  readonly hasPrevPage: boolean;
}

/** Canonical envelope wrapper returned by idempotent rollout trigger command. */
export interface IdempotentMigrationResult<T> {
  readonly statusCode: HttpStatus;
  readonly replayed: boolean;
  readonly body: {
    readonly success: true;
    readonly message: string;
    readonly data: T;
    readonly requestId: string;
  };
}
