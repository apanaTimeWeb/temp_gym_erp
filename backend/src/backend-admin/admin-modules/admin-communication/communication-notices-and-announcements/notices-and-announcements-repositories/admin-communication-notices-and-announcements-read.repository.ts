// RESPONSIBILITY: Parameterized read-only TENANT_DB queries for announcements list, KPIs, detail, and branch ownership (Rules 7, 39B, 70).
// FLOW: QueryService/Orchestrator -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero N+1).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { escapeLikePattern } from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-domain/admin-communication-notices-and-announcements.domain';

import type {
  RawAnnouncementKpiRow,
  RawAnnouncementRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notices-and-announcements/notices-and-announcements-types/admin-communication-notices-and-announcements.types';

export interface AnnouncementsListFilter {
  readonly gymId: string;
  readonly branchId?: string;
  readonly status?: string;
  readonly priority?: string;
  readonly search?: string;
  readonly page: number;
  readonly limit: number;
}

const ANNOUNCEMENT_SELECT = `
  SELECT a."id", a."title", a."body", a."priority", a."status", a."audience",
         a."target_branch_ids",
         COALESCE(
           (SELECT array_agg(b."name" ORDER BY b."name" ASC)
            FROM "branches" b
            WHERE b."gym_id" = a."gym_id"
              AND b."id" = ANY(a."target_branch_ids")
              AND b."deleted_at" IS NULL),
           ARRAY[]::text[]
         ) AS "branch_names",
         a."published_at", a."expires_at", a."is_pinned",
         a."view_count", a."acknowledged_count", a."created_by_name", a."created_at"
  FROM "announcements" a`;

/** Read-only repository for `TENANT_DB.announcements` list, KPIs, and scoped branch lookups. */
@Injectable()
export class AdminCommNoticesReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (q: (sql: string, p?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, p) => runner.query(sql, p));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Returns active branch ID+name pairs belonging strictly to caller `gym_id`. */
  async findActiveBranchesByIds(gymId: string, branchIds: readonly string[]): Promise<Array<{ id: string; name: string }>> {
    if (branchIds.length === 0) return [];
    const sql = `SELECT "id", "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = ANY($2::uuid[]) AND "is_active" = true AND "deleted_at" IS NULL ORDER BY "name" ASC`;
    return this.withRunner(async (q) => extractReturningRows<{ id: string; name: string }>(await q(sql, [gymId, branchIds])));
  }

  /** Returns all active branches for the authenticated gym (compose/filter options). */
  async findAllActiveBranches(gymId: string): Promise<Array<{ id: string; name: string }>> {
    const sql = `SELECT "id", "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL ORDER BY "is_primary" DESC, "name" ASC`;
    return this.withRunner(async (q) => extractReturningRows<{ id: string; name: string }>(await q(sql, [gymId])));
  }

  async findById(gymId: string, id: string): Promise<RawAnnouncementRow | null> {
    const sql = `${ANNOUNCEMENT_SELECT} WHERE a."gym_id" = $1::uuid AND a."id" = $2::uuid AND a."deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<RawAnnouncementRow>(await q(sql, [gymId, id]))[0] ?? null);
  }

  /** Lists paginated announcements pinned-first, newest published first. */
  async findPaginated(filter: AnnouncementsListFilter): Promise<{ rows: RawAnnouncementRow[]; total: number }> {
    const params: unknown[] = [filter.gymId];
    const where = ['a."gym_id" = $1::uuid', 'a."deleted_at" IS NULL'];
    if (filter.status && filter.status !== 'ALL') { params.push(filter.status); where.push(`a."status" = $${params.length}`); }
    if (filter.priority && filter.priority !== 'ALL') { params.push(filter.priority); where.push(`a."priority" = $${params.length}`); }
    if (filter.branchId) { params.push(filter.branchId); where.push(`a."target_branch_ids" @> ARRAY[$${params.length}::uuid]`); }
    if (filter.search) {
      params.push(`%${escapeLikePattern(filter.search)}%`);
      where.push(`(a."title" ILIKE $${params.length} ESCAPE '\\' OR a."body" ILIKE $${params.length} ESCAPE '\\')`);
    }
    const whereSql = where.join(' AND ');

    return this.withRunner(async (q) => {
      const countSql = `SELECT COUNT(*)::int AS "total" FROM "announcements" a WHERE ${whereSql}`;
      const total = Number(extractReturningRows<{ total: number }>(await q(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const lp = [...params, filter.limit, (filter.page - 1) * filter.limit];
      const sql = `${ANNOUNCEMENT_SELECT} WHERE ${whereSql} ORDER BY a."is_pinned" DESC, a."published_at" DESC NULLS LAST, a."created_at" DESC, a."id" ASC LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawAnnouncementRow>(await q(sql, lp)), total };
    });
  }

  /** Aggregates real KPI totals strictly scoped to caller `gym_id`. */
  async aggregateKpis(gymId: string): Promise<RawAnnouncementKpiRow | undefined> {
    const sql = `
      SELECT COUNT(*)::int AS "total",
             COUNT(*) FILTER (WHERE "status" = 'ACTIVE')::int AS "active",
             COUNT(*) FILTER (WHERE "status" = 'SCHEDULED')::int AS "scheduled",
             COUNT(*) FILTER (WHERE "status" = 'EXPIRED')::int AS "expired",
             COUNT(*) FILTER (WHERE "status" = 'DRAFT')::int AS "draft",
             COALESCE(SUM("view_count"), 0)::bigint::text AS "total_views",
             COUNT(*) FILTER (WHERE "is_pinned" = true)::int AS "pinned"
      FROM "announcements"
      WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`;
    return this.withRunner(async (q) => extractReturningRows<RawAnnouncementKpiRow>(await q(sql, [gymId]))[0]);
  }
}
