// RESPONSIBILITY: Read-only parameterized MASTER_DB aggregate probes for system-ops-overview (Rules 28, 39A, 99, 113).
// FLOW: QueryService -> SuperadminOverviewReadRepository -> events_outbox / platform_backups / platform_tenant_migration_runs.

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type { RawBackupSummaryRow } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-types/superadmin-overview.types';

/** Strictly read-only same-DB aggregate repository with zero sibling imports and zero PII. */
@Injectable()
export class SuperadminOverviewReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Live SELECT 1 connectivity probe against MASTER_DB. */
  async pingMasterDatabase(): Promise<boolean> {
    try {
      const dataSource = await this.masterDb.getDataSource();
      await dataSource.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }

  /** Counts PENDING background events in MASTER_DB.events_outbox. */
  async countPendingJobs(): Promise<number> {
    const dataSource = await this.masterDb.getDataSource();
    const rows = (await dataSource.query(
      `SELECT COUNT(*)::int AS "cnt"
       FROM "events_outbox"
       WHERE "status" = 'PENDING'::events_outbox_status_enum`,
    )) as Array<{ cnt: number }>;
    return Number(rows[0]?.cnt ?? 0);
  }

  /** Returns latest completed backup timestamp and count of FAILED backups in the last 24h. */
  async getBackupSummary(): Promise<RawBackupSummaryRow> {
    const dataSource = await this.masterDb.getDataSource();
    const rows = (await dataSource.query(
      `SELECT
         MAX("completed_at") FILTER (WHERE "status" = 'COMPLETED'::plat_backup_status_enum) AS "last_backup_at",
         COUNT(*) FILTER (
           WHERE "status" = 'FAILED'::plat_backup_status_enum
             AND "created_at" >= now() - interval '24 hours'
         )::int AS "failed_recent"
       FROM "platform_backups"
       WHERE "deleted_at" IS NULL`,
    )) as RawBackupSummaryRow[];
    return {
      last_backup_at: rows[0]?.last_backup_at ?? null,
      failed_recent: Number(rows[0]?.failed_recent ?? 0),
    };
  }

  /** Returns each gym's latest tenant migration run status (avoids stale historical FAILED masking recovery). */
  async listLatestMigrationStatuses(): Promise<string[]> {
    const dataSource = await this.masterDb.getDataSource();
    const rows = (await dataSource.query(
      `SELECT DISTINCT ON ("gym_id") "status"::text AS "status"
       FROM "platform_tenant_migration_runs"
       ORDER BY "gym_id", "created_at" DESC, "id" DESC`,
    )) as Array<{ status: string }>;
    return rows.map((row) => row.status);
  }
}
