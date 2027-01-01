// RESPONSIBILITY: Parameterized TENANT_DB read queries for coupons list, detail, real-redemption KPIs, timezone, and branch refs (Rules 7, 39B, 70, 118).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TENANT_DB (zero writes to sibling tables).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  COUPON_SORT_COLUMN_MAP,
  COUPONS_LIMITS,
  CouponDateRangeFilter,
  CouponStatusFilter,
  type CouponSortDirection,
  type CouponSortKey,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';

import type {
  CouponBranchRefWire,
  CouponDateBounds,
  RawCouponRow,
  RawCouponsKpiRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-types/admin-billing-coupons-management.types';
import type { EntityManager } from 'typeorm';

const COUPON_SELECT = `
  c."id", c."gym_id", c."code", c."description", c."discount_type",
  c."discount_value_minor", c."discount_percent", c."min_order_amount_minor",
  c."max_discount_minor", c."currency", c."assigned_branch_ids",
  c."valid_from_date"::text AS "valid_from_date", c."valid_until_date"::text AS "valid_until_date", c."max_uses", c."used_count",
  c."status", c."created_at",
  CASE WHEN c."assigned_branch_ids" ? 'all' THEN ARRAY['All Gyms']::text[]
    ELSE COALESCE((
      SELECT ARRAY_AGG(b."name" ORDER BY b."name" ASC)
      FROM "branches" b
      WHERE b."gym_id" = c."gym_id" AND b."deleted_at" IS NULL AND c."assigned_branch_ids" ? b."id"::text
    ), ARRAY[]::text[])
  END AS "assigned_branch_names"`;

export interface CouponsListFilterInput {
  readonly gymId: string;
  readonly search?: string;
  readonly status?: CouponStatusFilter;
  readonly dateRange?: CouponDateRangeFilter;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly bounds: CouponDateBounds;
  readonly sortKey: CouponSortKey;
  readonly sortDir: CouponSortDirection;
  readonly page: number;
  readonly limit: number;
}

/** Read repository enforcing gym_id isolation, allowlisted sorts, and statement_timeout reset. */
@Injectable()
export class AdminBillingCouponsManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(
    work: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>,
  ): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, params) => runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Queries paginated coupons with server-side filters and tenant-timezone expiry semantics. */
  async findPaginated(input: CouponsListFilterInput): Promise<{ rows: RawCouponRow[]; total: number }> {
    const params: unknown[] = [input.gymId];
    const where: string[] = ['c."gym_id" = $1::uuid', 'c."deleted_at" IS NULL'];

    if (input.search) {
      const escaped = input.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${escaped}%`);
      const i = params.length;
      where.push(`(c."code" ILIKE $${i} ESCAPE '\\' OR c."description" ILIKE $${i} ESCAPE '\\')`);
    }
    if (input.status && input.status !== CouponStatusFilter.ALL) {
      params.push(input.bounds.today);
      const tIdx = params.length;
      if (input.status === CouponStatusFilter.EXPIRED) {
        where.push(`(c."status" = 'EXPIRED' OR c."valid_until_date" < $${tIdx}::date)`);
      } else if (input.status === CouponStatusFilter.ACTIVE) {
        where.push(`(c."status" = 'ACTIVE' AND c."valid_until_date" >= $${tIdx}::date)`);
      } else {
        where.push(`(c."status" = 'DISABLED' AND c."valid_until_date" >= $${tIdx}::date)`);
      }
    }

    const range = input.dateRange ?? CouponDateRangeFilter.ALL_TIME;
    if (range === CouponDateRangeFilter.TODAY) {
      params.push(input.bounds.today);
      where.push(`c."valid_from_date" <= $${params.length}::date AND c."valid_until_date" >= $${params.length}::date`);
    } else if (range === CouponDateRangeFilter.THIS_WEEK) {
      params.push(input.bounds.today, input.bounds.weekStart);
      where.push(`c."valid_from_date" <= $${params.length - 1}::date AND c."valid_until_date" >= $${params.length}::date`);
    } else if (range === CouponDateRangeFilter.THIS_MONTH) {
      params.push(input.bounds.today, input.bounds.monthStart);
      where.push(`c."valid_from_date" <= $${params.length - 1}::date AND c."valid_until_date" >= $${params.length}::date`);
    } else if (range === CouponDateRangeFilter.CUSTOM && input.startDate && input.endDate) {
      params.push(input.endDate, input.startDate);
      where.push(`c."valid_from_date" <= $${params.length - 1}::date AND c."valid_until_date" >= $${params.length}::date`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = COUPON_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';
    const countSql = `SELECT COUNT(*)::int AS "total" FROM "coupons" c WHERE ${whereSql}`;

    return this.withRunner(async (q) => {
      const total = Number(extractReturningRows<{ total: number }>(await q(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };
      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `SELECT ${COUPON_SELECT} FROM "coupons" c WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir}, c."id" ASC LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`;
      return { rows: extractReturningRows<RawCouponRow>(await q(sql, listParams)), total };
    });
  }

  /** Fetches one active coupon row inside optional transactional EntityManager. */
  async findById(gymId: string, couponId: string, manager?: EntityManager): Promise<RawCouponRow | null> {
    const sql = `SELECT ${COUPON_SELECT} FROM "coupons" c WHERE c."gym_id" = $1::uuid AND c."id" = $2::uuid AND c."deleted_at" IS NULL LIMIT 1`;
    if (manager) return extractReturningRows<RawCouponRow>(await manager.query(sql, [gymId, couponId]))[0] ?? null;
    return this.withRunner(async (q) => extractReturningRows<RawCouponRow>(await q(sql, [gymId, couponId]))[0] ?? null);
  }

  /** Aggregates coupon KPIs using REAL unreversed coupon_redemptions rows (zero fabricated estimates — Rule 118). */
  async getKpis(gymId: string, today: string): Promise<RawCouponsKpiRow> {
    const sql = `
      WITH c_stats AS (
        SELECT COUNT(*)::int AS "total_coupons",
               COUNT(*) FILTER (WHERE "status" = 'ACTIVE' AND "valid_until_date" >= $2::date)::int AS "active_coupons",
               COALESCE(SUM("used_count"), 0)::int AS "total_redeemed"
        FROM "coupons" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
      ),
      r_cur AS (
        SELECT MIN("currency") AS "primary_currency", COUNT(DISTINCT "currency")::int AS "distinct_currencies"
        FROM "coupon_redemptions" WHERE "gym_id" = $1::uuid AND "reversed_at" IS NULL
      ),
      r_sum AS (
        SELECT COALESCE(SUM(cr."discount_minor"::bigint), 0)::bigint AS "revenue_lost_minor"
        FROM "coupon_redemptions" cr CROSS JOIN r_cur rc
        WHERE cr."gym_id" = $1::uuid AND cr."reversed_at" IS NULL AND cr."currency" = rc."primary_currency"
      )
      SELECT cs."total_coupons", cs."active_coupons", cs."total_redeemed", rs."revenue_lost_minor",
             COALESCE(rc."distinct_currencies", 0)::int AS "distinct_currencies",
             COALESCE(rc."primary_currency", 'INR') AS "primary_currency"
      FROM c_stats cs CROSS JOIN r_cur rc CROSS JOIN r_sum rs`;
    return this.withRunner(async (q) => extractReturningRows<RawCouponsKpiRow>(await q(sql, [gymId, today]))[0] ?? {
      total_coupons: 0, active_coupons: 0, total_redeemed: 0, revenue_lost_minor: 0, distinct_currencies: 0, primary_currency: 'INR',
    });
  }

  /** Reads tenant business_timezone from tenant_settings. */
  async getTenantTimezone(gymId: string, manager?: EntityManager): Promise<string> {
    const sql = `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`;
    if (manager) {
      return extractReturningRows<{ business_timezone: string }>(await manager.query(sql, [gymId]))[0]?.business_timezone || COUPONS_LIMITS.DEFAULT_TIMEZONE;
    }
    return this.withRunner(async (q) => extractReturningRows<{ business_timezone: string }>(await q(sql, [gymId]))[0]?.business_timezone || COUPONS_LIMITS.DEFAULT_TIMEZONE);
  }

  /** Lists active branch references for caller gymId (read-only lookup). */
  async findBranchRefs(gymId: string, branchIds?: readonly string[], manager?: EntityManager): Promise<CouponBranchRefWire[]> {
    const hasFilter = Array.isArray(branchIds) && branchIds.length > 0;
    const sql = hasFilter
      ? `SELECT "id", "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "is_active" = true AND "id" = ANY($2::uuid[]) ORDER BY "name" ASC`
      : `SELECT "id", "name" FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "is_active" = true ORDER BY "name" ASC`;
    const params = hasFilter ? [gymId, [...branchIds]] : [gymId];
    if (manager) return extractReturningRows<CouponBranchRefWire>(await manager.query(sql, params));
    return this.withRunner(async (q) => extractReturningRows<CouponBranchRefWire>(await q(sql, params)));
  }
}
