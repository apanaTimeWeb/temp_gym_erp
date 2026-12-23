// RESPONSIBILITY: Read-only parameterized PostgreSQL queries for system-ops-migrations (Rules 28, 39A, 94, 99).
// FLOW: QueryService -> SuperadminMigrationsReadRepository -> platform_tenant_migration_runs LEFT JOIN platform_gyms.

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { mapFilterStatusToDb } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-domain/superadmin-migrations.domain';

import type { MigrationFilterStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.enums';
import type {
  ActiveTenantMigrationTarget,
  RawMigrationRunRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-types/superadmin-migrations.types';

/** Parameterized read repository joining tenant names without exposing owner PII. */
@Injectable()
export class SuperadminMigrationsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Lists paginated migration run rows filtered by optional status. */
  async listRuns(params: {
    readonly page: number;
    readonly limit: number;
    readonly status?: MigrationFilterStatus;
  }): Promise<{ items: RawMigrationRunRow[]; total: number }> {
    const dbFilter = mapFilterStatusToDb(params.status);
    if (dbFilter === 'NONE') {
      // Unbacked rollback enum values return empty honestly.
      return { items: [], total: 0 };
    }

    const conditions: string[] = [];
    const values: unknown[] = [];

    if (dbFilter !== 'ALL') {
      values.push(dbFilter);
      conditions.push(`r."status" = $${values.length}::plat_mig_run_status_enum`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (params.page - 1) * params.limit;
    const dataSource = await this.masterDb.getDataSource();

    const countRows = (await dataSource.query(
      `SELECT COUNT(*)::int AS "total"
       FROM "platform_tenant_migration_runs" r
       ${whereClause}`,
      values,
    )) as Array<{ total: number }>;

    const dataValues = [...values, params.limit, offset];
    const items = (await dataSource.query(
      `SELECT
         r."id",
         r."gym_id",
         g."gym_name",
         r."from_version",
         r."to_version",
         r."status",
         r."error_summary",
         r."created_at",
         r."finished_at"
       FROM "platform_tenant_migration_runs" r
       LEFT JOIN "platform_gyms" g ON g."id" = r."gym_id"
       ${whereClause}
       ORDER BY r."created_at" DESC, r."id" DESC
       LIMIT $${dataValues.length - 1}::int
       OFFSET $${dataValues.length}::int`,
      dataValues,
    )) as RawMigrationRunRow[];

    return { items, total: Number(countRows[0]?.total ?? 0) };
  }

  /** Returns active non-deleted gyms eligible for rollout along with each gym's latest SUCCEEDED version. */
  async listActiveRolloutTargets(): Promise<ActiveTenantMigrationTarget[]> {
    const dataSource = await this.masterDb.getDataSource();
    return (await dataSource.query(
      `SELECT
         g."id" AS "gym_id",
         (
           SELECT r."to_version"
           FROM "platform_tenant_migration_runs" r
           WHERE r."gym_id" = g."id"
             AND r."status" = 'SUCCEEDED'::plat_mig_run_status_enum
           ORDER BY r."finished_at" DESC NULLS LAST, r."created_at" DESC
           LIMIT 1
         ) AS "latest_version"
       FROM "platform_gyms" g
       WHERE g."deleted_at" IS NULL
         AND g."access_status" = 'ACTIVE'::"platform_gyms_access_status_enum"
       ORDER BY g."created_at" ASC, g."id" ASC`,
    )) as ActiveTenantMigrationTarget[];
  }
}
