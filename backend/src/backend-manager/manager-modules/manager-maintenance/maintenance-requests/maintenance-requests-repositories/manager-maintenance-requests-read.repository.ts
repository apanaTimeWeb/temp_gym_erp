// RESPONSIBILITY: Parameterized TENANT_DB read queries for maintenance requests list, detail, KPIs, and timezone (Rules 7, 39B, 70, 92).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TENANT_DB (strictly gym_id + branch_id scoped).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  MAINTENANCE_LIMITS,
  MAINTENANCE_SORT_COLUMN_MAP,
  MaintenancePriorityFilter,
  MaintenanceStatusFilter,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';
import { MaintenanceRequestEntity } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-repositories/maintenance-request.entity';

import type {
  MaintenanceListFilterInput,
  RawMaintenanceStatsRow,
} from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-types/manager-maintenance-requests.types';
import type { DataSource, EntityManager, QueryRunner } from 'typeorm';

/** Escapes PostgreSQL ILIKE wildcard metacharacters (`\`, `%`, `_`). */
function escapeIlikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, '\\$&');
}

/** Read-only repository enforcing dual-layer gym_id + branch_id isolation and statement_timeout reset. */
@Injectable()
export class ManagerMaintenanceRequestsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (runner: QueryRunner, ds: DataSource) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work(runner, ds);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Queries paginated, filtered, and allowlist-sorted maintenance requests scoped to (gymId, branchId). */
  async findPaginated(input: MaintenanceListFilterInput): Promise<{ entities: MaintenanceRequestEntity[]; total: number }> {
    const params: unknown[] = [input.gymId, input.branchId];
    const where: string[] = ['m."gym_id" = $1::uuid', 'm."branch_id" = $2::uuid', 'm."deleted_at" IS NULL'];

    if (input.search) {
      params.push(`%${escapeIlikePattern(input.search)}%`);
      const idx = params.length;
      where.push(`(m."issue_summary" ILIKE $${idx} ESCAPE '\\' OR m."equipment_name" ILIKE $${idx} ESCAPE '\\' OR COALESCE(m."assigned_vendor", '') ILIKE $${idx} ESCAPE '\\')`);
    }
    if (input.status && input.status !== MaintenanceStatusFilter.ALL) {
      params.push(input.status);
      where.push(`m."status" = $${params.length}::"maint_req_status_enum"`);
    }
    if (input.priority && input.priority !== MaintenancePriorityFilter.ALL) {
      params.push(input.priority);
      where.push(`m."priority" = $${params.length}::"maint_req_priority_enum"`);
    }
    if (input.startDate || input.endDate) {
      params.push(input.timezone);
      const tzIdx = params.length;
      if (input.startDate) {
        params.push(input.startDate);
        where.push(`(m."created_at" AT TIME ZONE $${tzIdx})::date >= $${params.length}::date`);
      }
      if (input.endDate) {
        params.push(input.endDate);
        where.push(`(m."created_at" AT TIME ZONE $${tzIdx})::date <= $${params.length}::date`);
      }
    }

    const whereSql = where.join(' AND ');
    const orderCol = MAINTENANCE_SORT_COLUMN_MAP[input.sortKey] ?? 'm."created_at"';
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';

    return this.withRunner(async (runner, ds) => {
      const countRows = extractReturningRows<{ total: number }>(
        await runner.query(`SELECT COUNT(*)::int AS "total" FROM "maintenance_requests" m WHERE ${whereSql}`, params),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { entities: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const idRows = extractReturningRows<{ id: string }>(
        await runner.query(
          `SELECT m."id" FROM "maintenance_requests" m WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, m."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
          listParams,
        ),
      );
      const ids = idRows.map((r) => r.id);
      if (ids.length === 0) return { entities: [], total };

      const entities = await ds
        .getRepository(MaintenanceRequestEntity)
        .createQueryBuilder('m')
        .where('m.gymId = :gymId', { gymId: input.gymId })
        .andWhere('m.branchId = :branchId', { branchId: input.branchId })
        .andWhere('m.deletedAt IS NULL')
        .andWhere('m.id IN (:...ids)', { ids })
        .getMany();
      const orderMap = new Map(ids.map((id, pos) => [id, pos]));
      entities.sort((a, b) => (orderMap.get(a.id) ?? 0) - (orderMap.get(b.id) ?? 0));
      return { entities, total };
    });
  }

  /** Fetches one non-deleted maintenance ticket strictly scoped to (gymId, branchId). */
  async findById(
    gymId: string,
    branchId: string,
    id: string,
    manager?: EntityManager,
  ): Promise<MaintenanceRequestEntity | null> {
    if (manager) return manager.getRepository(MaintenanceRequestEntity).findOne({ where: { id, gymId, branchId } });
    return this.withRunner(async (runner) =>
      runner.manager.getRepository(MaintenanceRequestEntity).findOne({ where: { id, gymId, branchId } }),
    );
  }

  /** Aggregates queue KPI counts and open estimated minor-unit total scoped to (gymId, branchId). */
  async getStats(
    gymId: string,
    branchId: string,
    startDate?: string,
    endDate?: string,
    timezone: string = MAINTENANCE_LIMITS.DEFAULT_TIMEZONE,
  ): Promise<RawMaintenanceStatsRow> {
    const params: unknown[] = [gymId, branchId];
    const where: string[] = ['"gym_id" = $1::uuid', '"branch_id" = $2::uuid', '"deleted_at" IS NULL'];
    if (startDate || endDate) {
      params.push(timezone);
      const tzIdx = params.length;
      if (startDate) {
        params.push(startDate);
        where.push(`("created_at" AT TIME ZONE $${tzIdx})::date >= $${params.length}::date`);
      }
      if (endDate) {
        params.push(endDate);
        where.push(`("created_at" AT TIME ZONE $${tzIdx})::date <= $${params.length}::date`);
      }
    }
    const sql = `
      SELECT
        COUNT(*)::int AS "total",
        COUNT(*) FILTER (WHERE "status" = 'OPEN'::"maint_req_status_enum")::int AS "open_count",
        COUNT(*) FILTER (WHERE "status" = 'IN_PROGRESS'::"maint_req_status_enum")::int AS "in_progress_count",
        COUNT(*) FILTER (WHERE "status" = 'RESOLVED'::"maint_req_status_enum")::int AS "resolved_count",
        COUNT(*) FILTER (WHERE "status" = 'COMPLETED'::"maint_req_status_enum")::int AS "completed_count",
        COUNT(*) FILTER (WHERE "status" = 'CANCELLED'::"maint_req_status_enum")::int AS "cancelled_count",
        COALESCE(SUM("estimated_cost_minor") FILTER (WHERE "status"::text = ANY(ARRAY['OPEN','IN_PROGRESS']::text[])), 0)::bigint AS "open_estimated_cost_minor"
      FROM "maintenance_requests"
      WHERE ${where.join(' AND ')}`;

    return this.withRunner(async (runner) => {
      const rows = extractReturningRows<RawMaintenanceStatsRow>(await runner.query(sql, params));
      return (
        rows[0] ?? {
          total: 0, open_count: 0, in_progress_count: 0, resolved_count: 0,
          completed_count: 0, cancelled_count: 0, open_estimated_cost_minor: 0,
        }
      );
    });
  }

  /** Reads tenant business_timezone from tenant_settings (read-only). */
  async getTenantTimezone(gymId: string): Promise<string> {
    return this.withRunner(async (runner) => {
      const rows = extractReturningRows<{ business_timezone: string }>(
        await runner.query(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`,
          [gymId],
        ),
      );
      return rows[0]?.business_timezone || MAINTENANCE_LIMITS.DEFAULT_TIMEZONE;
    });
  }
}
