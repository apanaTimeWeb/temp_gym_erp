// RESPONSIBILITY: Read-only MASTER_DB queries for SaaS plans list, detail, activeTenants join, and business-controls (Rules 7, 70, 94).
// FLOW: QueryService -> ReadRepository -> MASTER_DB.platform_saas_plans + platform_saas_subscriptions / upgrade_requests.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { SUPERADMIN_PLANS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';
import {
  escapeLikePattern,
  resolvePlanOrderBySql,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-domain/superadmin-billing-plans-management.domain';

import type {
  PlanListQueryFilters,
  RawPlatformPlanRow,
  RawUpgradeMigrationRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-types/superadmin-billing-plans-management.types';

const SUB_COUNT_JOIN = `
  LEFT JOIN (
    SELECT "plan_id", COUNT(DISTINCT "gym_id")::integer AS "active_tenants"
    FROM "platform_saas_subscriptions"
    WHERE "deleted_at" IS NULL AND "status" IN ('TRIAL', 'ACTIVE', 'PAST_DUE')
    GROUP BY "plan_id"
  ) sub ON sub."plan_id" = p."id"
`;

const SELECT_PLAN_JOINED = `
  SELECT
    p."id", p."code", p."name", p."description", p."price_minor", p."price_annual_minor",
    p."setup_fee_minor", p."currency", p."member_limit", p."max_staff", p."branch_limit",
    p."db_limit_gb", p."binary_limit_gb", p."features_json", p."is_public", p."trial_days",
    p."version_number", p."is_active", p."updated_at",
    COALESCE(sub."active_tenants", 0)::integer AS "active_tenants"
  FROM "platform_saas_plans" p
  ${SUB_COUNT_JOIN}
`;

/** Read repository owning paginated plans listing, detail lookup, and business-controls queries. */
@Injectable()
export class SuperadminBillingPlansReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Queries filtered/sorted paginated active+archived plans with fan-out-free activeTenants counts. */
  async listPlans(
    filters: PlanListQueryFilters,
    page: number,
    limit: number,
  ): Promise<{ rows: RawPlatformPlanRow[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const conditions: string[] = ['p."deleted_at" IS NULL'];
    const params: unknown[] = [];

    if (filters.status === 'ACTIVE') conditions.push('p."is_active" = true');
    if (filters.status === 'ARCHIVED') conditions.push('p."is_active" = false');
    if (filters.search) {
      params.push(`%${escapeLikePattern(filters.search)}%`);
      const idx = params.length;
      conditions.push(
        `(p."name" ILIKE $${idx} ESCAPE '\\' OR p."code" ILIKE $${idx} ESCAPE '\\' OR p."id"::text ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    const whereSql = `WHERE ${conditions.join(' AND ')}`;
    const countRaw: unknown = await ds.query(
      `SELECT COUNT(*)::bigint AS "total" FROM "platform_saas_plans" p ${whereSql}`,
      params,
    );
    const total = Number(extractReturningRows<{ total: string | number }>(countRaw)[0]?.total ?? 0);
    if (total === 0) return { rows: [], total: 0 };

    const orderSql = resolvePlanOrderBySql(filters.sortBy, filters.order);
    const rowsRaw: unknown = await ds.query(
      `${SELECT_PLAN_JOINED}
       ${whereSql}
       ORDER BY ${orderSql}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, (page - 1) * limit],
    );
    return { rows: extractReturningRows<RawPlatformPlanRow>(rowsRaw), total };
  }

  /** Fetches one non-deleted plan UUID with activeTenants count. */
  async findById(planId: string): Promise<RawPlatformPlanRow | null> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `${SELECT_PLAN_JOINED} WHERE p."id" = $1 AND p."deleted_at" IS NULL LIMIT 1`,
      [planId],
    );
    return extractReturningRows<RawPlatformPlanRow>(raw)[0] ?? null;
  }

  /** Reads bounded catalog plans and top currency-safe pending upgrade migration group. */
  async fetchBusinessControls(): Promise<{
    plans: RawPlatformPlanRow[];
    migration: RawUpgradeMigrationRow | undefined;
  }> {
    const ds = await this.masterDb.getDataSource();
    const [plansRaw, migRaw]: [unknown, unknown] = await Promise.all([
      ds.query(
        `${SELECT_PLAN_JOINED}
         WHERE p."deleted_at" IS NULL
         ORDER BY p."price_minor" ASC, p."name" ASC
         LIMIT $1`,
        [SUPERADMIN_PLANS_LIMITS.MAX_CONTROLS_ROWS],
      ),
      ds.query(`
        SELECT
          cp."name" AS "from_plan",
          rp."name" AS "to_plan",
          COALESCE(cp."currency", rp."currency", 'INR') AS "currency",
          COUNT(*)::integer AS "tenants",
          COALESCE(SUM(CASE WHEN cp."id" IS NOT NULL AND cp."currency" = rp."currency" THEN rp."price_minor" - cp."price_minor" ELSE 0 END), 0)::bigint AS "monthly_change",
          COUNT(*) FILTER (WHERE cp."id" IS NOT NULL AND (rp."member_limit" < cp."member_limit" OR rp."branch_limit" < cp."branch_limit"))::integer AS "limit_conflicts"
        FROM "platform_saas_plan_upgrade_requests" ur
        LEFT JOIN "platform_saas_plans" cp ON cp."id" = ur."current_plan_id"
        INNER JOIN "platform_saas_plans" rp ON rp."id" = ur."requested_plan_id"
        WHERE ur."deleted_at" IS NULL AND ur."status" = 'PENDING'
        GROUP BY cp."name", rp."name", COALESCE(cp."currency", rp."currency", 'INR')
        ORDER BY COUNT(*) DESC, rp."name" ASC
        LIMIT 1
      `),
    ]);
    return {
      plans: extractReturningRows<RawPlatformPlanRow>(plansRaw),
      migration: extractReturningRows<RawUpgradeMigrationRow>(migRaw)[0],
    };
  }
}
