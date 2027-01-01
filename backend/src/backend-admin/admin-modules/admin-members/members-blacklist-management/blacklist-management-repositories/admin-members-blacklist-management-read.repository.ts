// RESPONSIBILITY: Parameterized TENANT_DB read queries for blacklist list, detail, KPIs, timezone, and member/branch refs (Rules 7, 39B, 70).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TENANT_DB (zero writes to sibling tables).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  BLACKLIST_LIMITS,
  BLACKLIST_SORT_COLUMN_MAP,
  BlacklistScopeFilter,
  type BlacklistSortDirection,
  type BlacklistSortKey,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-constants/admin-members-blacklist-management.constants';

import type {
  RawBlacklistKpiRow,
  RawBlacklistRow,
  RawBranchRefRow,
  RawMemberRefRow,
} from '@/backend-admin/admin-modules/admin-members/members-blacklist-management/blacklist-management-types/admin-members-blacklist-management.types';
import type { EntityManager } from 'typeorm';

const BLACKLIST_SELECT = `
  mb."id", mb."gym_id", mb."branch_id", mb."member_id", m."member_code",
  m."full_name" AS "member_name", m."phone" AS "member_phone", m."email" AS "member_email",
  mb."reason", mb."blacklisted_by_user_id", mb."blacklisted_by_label", mb."scope",
  mb."assigned_branch_ids", mb."is_active", mb."lifted_at", mb."created_at", mb."history",
  CASE WHEN mb."scope" = 'GLOBAL' THEN ARRAY['All Gyms']::text[]
    ELSE COALESCE((
      SELECT ARRAY_AGG(b."name" ORDER BY b."name" ASC)
      FROM "branches" b
      WHERE b."gym_id" = mb."gym_id" AND b."deleted_at" IS NULL AND mb."assigned_branch_ids" ? b."id"::text
    ), ARRAY[]::text[])
  END AS "assigned_branch_names"`;

export interface BlacklistListFilterInput {
  readonly gymId: string;
  readonly search?: string;
  readonly scope?: BlacklistScopeFilter;
  readonly branchId?: string;
  readonly isActive?: boolean;
  readonly sortKey: BlacklistSortKey;
  readonly sortDir: BlacklistSortDirection;
  readonly page: number;
  readonly limit: number;
}

/** Read repository enforcing gym_id isolation, allowlisted sorts, and statement_timeout reset. */
@Injectable()
export class AdminMembersBlacklistManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries paginated blacklist entries joined read-only with members and branch names. */
  async findPaginated(input: BlacklistListFilterInput): Promise<{ rows: RawBlacklistRow[]; total: number }> {
    const params: unknown[] = [input.gymId];
    const where: string[] = ['mb."gym_id" = $1::uuid', 'mb."deleted_at" IS NULL'];

    if (input.search) {
      const escapedSearch = input.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${escapedSearch}%`);
      const i = params.length;
      where.push(`(m."full_name" ILIKE $${i} ESCAPE '\\' OR m."member_code" ILIKE $${i} ESCAPE '\\' OR COALESCE(m."email", '') ILIKE $${i} ESCAPE '\\' OR m."phone" ILIKE $${i} ESCAPE '\\' OR mb."reason" ILIKE $${i} ESCAPE '\\')`);
    }
    if (input.scope && input.scope !== BlacklistScopeFilter.ALL) {
      params.push(input.scope);
      where.push(`mb."scope" = $${params.length}::"mem_blacklist_scope_enum"`);
    }
    if (input.branchId) {
      params.push(input.branchId);
      where.push(`(mb."scope" = 'GLOBAL' OR mb."assigned_branch_ids" ? $${params.length})`);
    }
    if (input.isActive !== undefined) {
      params.push(input.isActive);
      where.push(`mb."is_active" = $${params.length}::boolean`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = BLACKLIST_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';
    const countSql = `SELECT COUNT(*)::int AS "total" FROM "member_blacklist_entries" mb INNER JOIN "members" m ON m."id" = mb."member_id" AND m."gym_id" = mb."gym_id" WHERE ${whereSql}`;

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const total = Number(extractReturningRows<{ total: number }>(await runner.query(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `SELECT ${BLACKLIST_SELECT} FROM "member_blacklist_entries" mb INNER JOIN "members" m ON m."id" = mb."member_id" AND m."gym_id" = mb."gym_id" WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, mb."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`;
      return { rows: extractReturningRows<RawBlacklistRow>(await runner.query(sql, listParams)), total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one joined blacklist row inside optional transactional EntityManager. */
  async findById(gymId: string, entryId: string, manager?: EntityManager): Promise<RawBlacklistRow | null> {
    const sql = `SELECT ${BLACKLIST_SELECT} FROM "member_blacklist_entries" mb INNER JOIN "members" m ON m."id" = mb."member_id" AND m."gym_id" = mb."gym_id" WHERE mb."gym_id" = $1::uuid AND mb."id" = $2::uuid AND mb."deleted_at" IS NULL LIMIT 1`;
    if (manager) return extractReturningRows<RawBlacklistRow>(await manager.query(sql, [gymId, entryId]))[0] ?? null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<RawBlacklistRow>(await runner.query(sql, [gymId, entryId]))[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Computes blacklist KPI counters using tenant business_timezone month bounds. */
  async getKpis(gymId: string, monthStart: string, monthEnd: string, timezone: string): Promise<RawBlacklistKpiRow> {
    const sql = `
      SELECT
        COUNT(*) FILTER (WHERE "is_active" = true)::int AS "total_blacklisted",
        COUNT(*) FILTER (WHERE "is_active" = true AND "scope" = 'GLOBAL')::int AS "global_bans",
        COUNT(*) FILTER (WHERE "is_active" = true AND "scope" = 'SPECIFIC')::int AS "gym_specific_bans",
        COUNT(*) FILTER (WHERE ("created_at" AT TIME ZONE $4)::date >= $2::date AND ("created_at" AT TIME ZONE $4)::date <= $3::date)::int AS "added_this_month"
      FROM "member_blacklist_entries"
      WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const tzRows = extractReturningRows<{ business_timezone: string }>(
        await runner.query(`SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`, [gymId]),
      );
      const effectiveTz = tzRows[0]?.business_timezone || timezone || BLACKLIST_LIMITS.DEFAULT_TIMEZONE;
      const raw: unknown = await runner.query(sql, [gymId, monthStart, monthEnd, effectiveTz]);
      return extractReturningRows<RawBlacklistKpiRow>(raw)[0] ?? { total_blacklisted: 0, global_bans: 0, gym_specific_bans: 0, added_this_month: 0 };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant business_timezone for KPI date bounds (read-only). */
  async getTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<{ business_timezone: string }>(
        await runner.query(`SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`, [gymId]),
      );
      return rows[0]?.business_timezone || BLACKLIST_LIMITS.DEFAULT_TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Validates member ownership inside caller gymId (read-only, zero writes to members). */
  async findMemberRef(manager: EntityManager, gymId: string, memberId: string): Promise<RawMemberRefRow | null> {
    const raw: unknown = await manager.query(
      `SELECT "id", "branch_id", "full_name" FROM "members" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [gymId, memberId],
    );
    return extractReturningRows<RawMemberRefRow>(raw)[0] ?? null;
  }

  /** Validates assigned branch UUIDs exist inside caller gymId (read-only). */
  async findBranchRefs(manager: EntityManager, gymId: string, branchIds: readonly string[]): Promise<RawBranchRefRow[]> {
    if (branchIds.length === 0) return [];
    const raw: unknown = await manager.query(
      `SELECT "id", "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "is_active" = true AND "id" = ANY($2::uuid[])`,
      [gymId, [...branchIds]],
    );
    return extractReturningRows<RawBranchRefRow>(raw);
  }
}
