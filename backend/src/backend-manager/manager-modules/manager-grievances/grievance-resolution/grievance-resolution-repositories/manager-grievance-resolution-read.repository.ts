// RESPONSIBILITY: Parameterized TENANT_DB read queries for grievances list, detail, KPIs, timezone, and member check (Rules 7, 39B, 70, 92).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TENANT_DB (strictly gym_id + branch_id scoped).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  GrievanceCategoryFilter,
  GRIEVANCE_LIMITS,
  GRIEVANCE_SORT_COLUMN_MAP,
  GrievanceStatusFilter,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';
import { GrievanceEntity } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';

import type {
  GrievanceListFilterInput,
  RawGrievanceStatsRow,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';
import type { EntityManager } from 'typeorm';

/** Read-only repository enforcing dual-layer gym_id + branch_id isolation and statement_timeout reset. */
@Injectable()
export class ManagerGrievanceResolutionReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries paginated, filtered, and allowlist-sorted grievances scoped to (gymId, branchId). */
  async findPaginated(input: GrievanceListFilterInput): Promise<{ entities: GrievanceEntity[]; total: number }> {
    const params: unknown[] = [input.gymId, input.branchId, input.timezone];
    const where: string[] = ['g."gym_id" = $1::uuid', 'g."branch_id" = $2::uuid', 'g."deleted_at" IS NULL'];

    if (input.search) {
      params.push(`%${input.search}%`);
      const idx = params.length;
      where.push(`(g."member_name" ILIKE $${idx} OR g."subject" ILIKE $${idx} OR COALESCE(g."description", '') ILIKE $${idx})`);
    }
    if (input.status && input.status !== GrievanceStatusFilter.ALL) {
      params.push(input.status);
      where.push(`g."status" = $${params.length}::"grievances_status_enum"`);
    }
    if (input.category && input.category !== GrievanceCategoryFilter.ALL) {
      params.push(input.category);
      where.push(`g."category" = $${params.length}::"grievances_category_enum"`);
    }
    if (input.startDate) {
      params.push(input.startDate);
      where.push(`(g."created_at" AT TIME ZONE $3)::date >= $${params.length}::date`);
    }
    if (input.endDate) {
      params.push(input.endDate);
      where.push(`(g."created_at" AT TIME ZONE $3)::date <= $${params.length}::date`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = GRIEVANCE_SORT_COLUMN_MAP[input.sortKey] ?? 'g."created_at"';
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const countRows = extractReturningRows<{ total: number }>(
        await runner.query(`SELECT COUNT(*)::int AS "total" FROM "grievances" g WHERE ${whereSql}`, params),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { entities: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const idRows = extractReturningRows<{ id: string }>(
        await runner.query(
          `SELECT g."id" FROM "grievances" g WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, g."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
          listParams,
        ),
      );
      const ids = idRows.map((r) => r.id);
      if (ids.length === 0) return { entities: [], total };

      const entities = await ds
        .getRepository(GrievanceEntity)
        .createQueryBuilder('g')
        .where('g.gymId = :gymId', { gymId: input.gymId })
        .andWhere('g.branchId = :branchId', { branchId: input.branchId })
        .andWhere('g.deletedAt IS NULL')
        .andWhere('g.id IN (:...ids)', { ids })
        .getMany();
      const orderMap = new Map(ids.map((id, pos) => [id, pos]));
      entities.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
      return { entities, total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one non-deleted grievance strictly scoped to (gymId, branchId). */
  async findById(gymId: string, branchId: string, id: string, manager?: EntityManager): Promise<GrievanceEntity | null> {
    const repo = manager
      ? manager.getRepository(GrievanceEntity)
      : (await this.tenantDbManager.getCurrentTenantDataSource()).getRepository(GrievanceEntity);
    return repo.findOne({ where: { id, gymId, branchId } });
  }

  /** Aggregates queue KPI counts scoped to (gymId, branchId) and optional tenant-TZ date bounds. */
  async getStats(
    gymId: string,
    branchId: string,
    startDate?: string,
    endDate?: string,
    timezone: string = GRIEVANCE_LIMITS.DEFAULT_TIMEZONE,
  ): Promise<RawGrievanceStatsRow> {
    const params: unknown[] = [gymId, branchId, timezone];
    const where: string[] = ['"gym_id" = $1::uuid', '"branch_id" = $2::uuid', '"deleted_at" IS NULL'];
    if (startDate) {
      params.push(startDate);
      where.push(`("created_at" AT TIME ZONE $3)::date >= $${params.length}::date`);
    }
    if (endDate) {
      params.push(endDate);
      where.push(`("created_at" AT TIME ZONE $3)::date <= $${params.length}::date`);
    }
    const sql = `
      SELECT
        COUNT(*)::int AS "total",
        COUNT(*) FILTER (WHERE "status" = 'OPEN'::"grievances_status_enum")::int AS "open_count",
        COUNT(*) FILTER (WHERE "status" = 'RESOLVING'::"grievances_status_enum")::int AS "resolving_count",
        COUNT(*) FILTER (WHERE "status" = 'INVESTIGATING'::"grievances_status_enum")::int AS "investigating_count",
        COUNT(*) FILTER (WHERE "status" = 'RESOLVED'::"grievances_status_enum")::int AS "resolved_count",
        COUNT(*) FILTER (WHERE "status" = 'CLOSED'::"grievances_status_enum")::int AS "closed_count"
      FROM "grievances"
      WHERE ${where.join(' AND ')}`;

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<RawGrievanceStatsRow>(await runner.query(sql, params));
      return (
        rows[0] ?? {
          total: 0,
          open_count: 0,
          resolving_count: 0,
          investigating_count: 0,
          resolved_count: 0,
          closed_count: 0,
        }
      );
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant business_timezone from tenant_settings (read-only). */
  async getTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<{ business_timezone: string }>(
        await runner.query(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`,
          [gymId],
        ),
      );
      return rows[0]?.business_timezone || GRIEVANCE_LIMITS.DEFAULT_TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Verifies an optional memberId belongs to the caller's (gymId, branchId) inside an active transaction. */
  async doesMemberExistInBranch(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    memberId: string,
  ): Promise<boolean> {
    const raw: unknown = await manager.query(
      `SELECT "id" FROM "members" WHERE "id" = $1::uuid AND "gym_id" = $2::uuid AND "branch_id" = $3::uuid AND "deleted_at" IS NULL LIMIT 1`,
      [memberId, gymId, branchId],
    );
    return extractReturningRows<{ id: string }>(raw).length > 0;
  }
}
