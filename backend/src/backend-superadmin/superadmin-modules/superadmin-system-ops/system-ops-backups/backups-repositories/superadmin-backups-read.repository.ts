// RESPONSIBILITY: Parameterized MASTER_DB read queries for backups, global schedule, health, and restore history (Rules 0A.2, 17, 75, 94).
// FLOW: QueryService/Orchestrator -> SuperadminBackupsReadRepository -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { BACKUPS_DEFAULTS } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';
import {
  escapeBackupLikePattern,
  mapWireStatusToDbStatuses,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-domain/superadmin-backups.domain';

import type { BackupWireStatus } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.enums';
import type {
  RawBackupRow,
  RawBackupScheduleRow,
  RawRestoreRunRow,
  RawTenantBackupHealthRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-types/superadmin-backups.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository querying owned backup tables with read-only LEFT JOIN platform_gyms. */
@Injectable()
export class SuperadminBackupsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Returns paginated active backup rows matching wildcard-safe search and status filter. */
  async listBackups(input: {
    page: number;
    limit: number;
    search?: string;
    status?: BackupWireStatus;
  }): Promise<{ items: RawBackupRow[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const conditions: string[] = ['b."deleted_at" IS NULL'];
    const params: unknown[] = [];

    const trimmed = input.search?.trim();
    if (trimmed) {
      params.push(`%${escapeBackupLikePattern(trimmed.toLowerCase())}%`);
      const i = params.length;
      conditions.push(
        `(LOWER(COALESCE(g."gym_name", 'platform master')) LIKE $${i}::text ESCAPE '\\'` +
          ` OR LOWER(COALESCE(g."db_name", b."database_name", 'master_db')) LIKE $${i}::text ESCAPE '\\'` +
          ` OR LOWER(b."id"::text) LIKE $${i}::text ESCAPE '\\')`,
      );
    }

    if (input.status) {
      const dbStatuses = mapWireStatusToDbStatuses(input.status);
      params.push(dbStatuses);
      conditions.push(`b."status" = ANY($${params.length}::plat_backup_status_enum[])`);
    }

    const whereSql = conditions.join(' AND ');
    const countRaw: unknown = await ds.query(
      `SELECT COUNT(*)::int AS "total"
       FROM "platform_backups" b
       LEFT JOIN "platform_gyms" g ON g."id" = b."gym_id" AND g."deleted_at" IS NULL
       WHERE ${whereSql}`,
      params,
    );
    const total = Number(extractReturningRows<{ total: number }>(countRaw)[0]?.total ?? 0);

    const offset = (input.page - 1) * input.limit;
    const rowsParams = [...params, input.limit, offset];
    const limitIdx = rowsParams.length - 1;
    const offsetIdx = rowsParams.length;
    const raw: unknown = await ds.query(
      `SELECT
         b."id", b."gym_id", g."gym_name", g."db_name", b."database_name",
         b."object_key", b."storage_ready", b."status", b."size_bytes",
         b."completed_at", b."created_at"
       FROM "platform_backups" b
       LEFT JOIN "platform_gyms" g ON g."id" = b."gym_id" AND g."deleted_at" IS NULL
       WHERE ${whereSql}
       ORDER BY COALESCE(b."completed_at", b."created_at") DESC, b."id" DESC
       LIMIT $${limitIdx}::int OFFSET $${offsetIdx}::int`,
      rowsParams,
    );
    return { total, items: extractReturningRows<RawBackupRow>(raw) };
  }

  /** Fetches one active backup snapshot row joined with optional tenant gym metadata. */
  async findActiveById(backupId: string, manager?: EntityManager): Promise<RawBackupRow | null> {
    const runner = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await runner.query(
      `SELECT
         b."id", b."gym_id", g."gym_name", g."db_name", b."database_name",
         b."object_key", b."storage_ready", b."status", b."size_bytes",
         b."completed_at", b."created_at"
       FROM "platform_backups" b
       LEFT JOIN "platform_gyms" g ON g."id" = b."gym_id" AND g."deleted_at" IS NULL
       WHERE b."id" = $1::uuid AND b."deleted_at" IS NULL
       LIMIT 1`,
      [backupId],
    );
    return extractReturningRows<RawBackupRow>(raw)[0] ?? null;
  }

  /** Returns the active global backup schedule row (gym_id IS NULL) if persisted. */
  async findGlobalSchedule(manager?: EntityManager): Promise<RawBackupScheduleRow | null> {
    const runner = manager ?? (await this.masterDb.getDataSource());
    const raw: unknown = await runner.query(
      `SELECT "id", "cron_expr", "retention_days", "is_enabled", "updated_at"
       FROM "platform_backup_schedules"
       WHERE "gym_id" IS NULL AND "deleted_at" IS NULL
       LIMIT 1`,
    );
    return extractReturningRows<RawBackupScheduleRow>(raw)[0] ?? null;
  }

  /** Aggregates latest backup posture per active tenant gym using fan-out-free LATERAL join. */
  async listTenantBackupHealth(): Promise<RawTenantBackupHealthRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         g."id" AS "gym_id",
         g."gym_name",
         COALESCE(lb."completed_at", lb."created_at") AS "last_backup_at",
         lb."size_bytes",
         lb."status" AS "latest_status"
       FROM "platform_gyms" g
       LEFT JOIN LATERAL (
         SELECT b."completed_at", b."created_at", b."size_bytes", b."status"
         FROM "platform_backups" b
         WHERE b."gym_id" = g."id" AND b."deleted_at" IS NULL
         ORDER BY COALESCE(b."completed_at", b."created_at") DESC, b."id" DESC
         LIMIT 1
       ) lb ON true
       WHERE g."deleted_at" IS NULL
       ORDER BY g."gym_name" ASC, g."id" ASC
       LIMIT $1::int`,
      [BACKUPS_DEFAULTS.MAX_HEALTH_GYM_ROWS],
    );
    return extractReturningRows<RawTenantBackupHealthRow>(raw);
  }

  /** Returns recent restore runs ordered newest-first for the backups health endpoint. */
  async listRecentRestoreRuns(): Promise<RawRestoreRunRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "scope", "duration_minutes", "status", "completed_at", "created_at"
       FROM "platform_backup_restore_runs"
       WHERE "deleted_at" IS NULL
       ORDER BY COALESCE("completed_at", "created_at") DESC, "id" DESC
       LIMIT $1::int`,
      [BACKUPS_DEFAULTS.MAX_RESTORE_HISTORY_ROWS],
    );
    return extractReturningRows<RawRestoreRunRow>(raw);
  }
}
