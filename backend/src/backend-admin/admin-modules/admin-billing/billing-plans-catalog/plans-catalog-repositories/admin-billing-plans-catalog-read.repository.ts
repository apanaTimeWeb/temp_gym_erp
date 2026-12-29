// RESPONSIBILITY: Parameterized TENANT_DB read queries for membership_plans and active-subscription delete guard (Rules 7, 39B, 70).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TENANT_DB (zero writes to sibling tables).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  PLAN_SORT_COLUMN_MAP,
  PlanTierFilter,
  type PlanSortDirection,
  type PlanSortKey,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';

import type { RawPlanRow } from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-types/admin-billing-plans-catalog.types';
import type { EntityManager } from 'typeorm';

const PLAN_SELECT_COLUMNS = `
  mp."id", mp."gym_id", mp."code", mp."name", mp."description",
  mp."duration_days", mp."price_minor", mp."currency", mp."is_active",
  mp."tier", mp."price_1_month_minor", mp."price_3_month_minor",
  mp."price_6_month_minor", mp."price_12_month_minor", mp."price_custom_minor",
  mp."features", mp."freeze_allowed", mp."joining_fee_minor",
  mp."pt_sessions_included", mp."tax_rate_bps"`;

export interface PlansListFilterInput {
  readonly gymId: string;
  readonly search?: string;
  readonly tier?: PlanTierFilter;
  readonly isActive?: boolean;
  readonly sortKey: PlanSortKey;
  readonly sortDir: PlanSortDirection;
  readonly page: number;
  readonly limit: number;
}

/** Read repository enforcing gym_id isolation, allowlisted sorts, and statement_timeout reset. */
@Injectable()
export class AdminBillingPlansCatalogReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries paginated membership plans with server-side search/tier/active filters. */
  async findPaginated(input: PlansListFilterInput): Promise<{ rows: RawPlanRow[]; total: number }> {
    const params: unknown[] = [input.gymId];
    const where: string[] = ['mp."gym_id" = $1::uuid', 'mp."deleted_at" IS NULL'];

    if (input.search) {
      const escaped = input.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${escaped}%`);
      const i = params.length;
      where.push(`(mp."name" ILIKE $${i} ESCAPE '\\' OR mp."code" ILIKE $${i} ESCAPE '\\')`);
    }
    if (input.tier && input.tier !== PlanTierFilter.ALL) {
      params.push(input.tier);
      where.push(`mp."tier" = $${params.length}::"mem_plans_tier_enum"`);
    }
    if (input.isActive !== undefined) {
      params.push(input.isActive);
      where.push(`mp."is_active" = $${params.length}::boolean`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = PLAN_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';
    const countSql = `SELECT COUNT(*)::int AS "total" FROM "membership_plans" mp WHERE ${whereSql}`;

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const total = Number(extractReturningRows<{ total: number }>(await runner.query(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `SELECT ${PLAN_SELECT_COLUMNS} FROM "membership_plans" mp WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, mp."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`;
      return { rows: extractReturningRows<RawPlanRow>(await runner.query(sql, listParams)), total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one active membership plan scoped to caller gymId (optional transactional manager). */
  async findById(gymId: string, planId: string, manager?: EntityManager): Promise<RawPlanRow | null> {
    const sql = `SELECT ${PLAN_SELECT_COLUMNS} FROM "membership_plans" mp WHERE mp."gym_id" = $1::uuid AND mp."id" = $2::uuid AND mp."deleted_at" IS NULL LIMIT 1`;
    if (manager) return extractReturningRows<RawPlanRow>(await manager.query(sql, [gymId, planId]))[0] ?? null;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<RawPlanRow>(await runner.query(sql, [gymId, planId]))[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Counts active, pending, or frozen subscriptions referencing planId (read-only delete guard). */
  async countBlockingSubscriptions(manager: EntityManager, gymId: string, planId: string): Promise<number> {
    const raw: unknown = await manager.query(
      `SELECT COUNT(*)::int AS "total"
       FROM "member_subscriptions"
       WHERE "gym_id" = $1::uuid AND "plan_id" = $2::uuid
         AND "deleted_at" IS NULL AND "status" IN ('ACTIVE', 'PENDING', 'FROZEN')`,
      [gymId, planId],
    );
    return Number(extractReturningRows<{ total: number }>(raw)[0]?.total ?? 0);
  }
}
