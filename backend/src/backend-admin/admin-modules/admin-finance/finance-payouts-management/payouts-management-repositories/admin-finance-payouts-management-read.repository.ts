// RESPONSIBILITY: Parameterized TENANT_DB read queries for payouts list, detail, branch ownership, and KPI rollups (Rules 7, 39B, 70, 109).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero N+1).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  PAYOUT_SORT_COLUMN_MAP,
  PayoutStatusFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';

import type {
  PayoutSortDirection,
  PayoutSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';
import type {
  RawPayoutKpiCurrencyRow,
  RawPayoutRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-types/admin-finance-payouts-management.types';

export interface PayoutsQueryInput {
  readonly gymId: string;
  readonly branchId?: string;
  readonly month?: string;
  readonly status?: PayoutStatusFilter;
  readonly sortKey: PayoutSortKey;
  readonly sortDir: PayoutSortDirection;
  readonly page: number;
  readonly limit: number;
}

const PAYOUT_SELECT = `
  SELECT p."id", p."branch_id", b."name" AS "branch_name", p."recipient_name", p."period_month",
         p."amount_minor", p."gross_revenue_minor"::text, p."staff_payroll_minor"::text,
         p."operational_expenses_minor"::text, p."platform_fee_minor"::text, p."net_profit_minor"::text,
         p."currency", p."status", p."reference_code", p."paid_at",
         p."approved_by_user_id", p."approved_at", p."rejection_reason"
  FROM "payouts" p
  LEFT JOIN "branches" b ON b."id" = p."branch_id" AND b."gym_id" = p."gym_id" AND b."deleted_at" IS NULL`;

/** Read repository for `TENANT_DB.payouts` list, detail, and KPI aggregation. */
@Injectable()
export class AdminFinancePayoutsManagementReadRepository {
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

  async existsActiveBranch(gymId: string, branchId: string): Promise<boolean> {
    const sql = `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<{ ok: number }>(await q(sql, [gymId, branchId])).length > 0);
  }

  async findById(gymId: string, id: string): Promise<RawPayoutRow | null> {
    const sql = `${PAYOUT_SELECT} WHERE p."gym_id" = $1::uuid AND p."id" = $2::uuid AND p."deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<RawPayoutRow>(await q(sql, [gymId, id]))[0] ?? null);
  }

  /** Lists paginated payout rows scoped strictly to `gym_id`. */
  async findPaginated(input: PayoutsQueryInput): Promise<{ rows: RawPayoutRow[]; total: number }> {
    const params: unknown[] = [input.gymId];
    const where: string[] = ['p."gym_id" = $1::uuid', 'p."deleted_at" IS NULL'];
    if (input.branchId) { params.push(input.branchId); where.push(`p."branch_id" = $${params.length}::uuid`); }
    if (input.month) { params.push(input.month); where.push(`p."period_month" = $${params.length}`); }
    if (input.status && input.status !== PayoutStatusFilter.ALL) {
      params.push(input.status);
      where.push(`p."status" = $${params.length}::"payouts_status_enum"`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = PAYOUT_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';

    return this.withRunner(async (q) => {
      const countSql = `SELECT COUNT(*)::int AS "total" FROM "payouts" p WHERE ${whereSql}`;
      const total = Number(extractReturningRows<{ total: number }>(await q(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const lp = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `${PAYOUT_SELECT} WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir} NULLS LAST, p."id" ASC LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawPayoutRow>(await q(sql, lp)), total };
    });
  }

  /** Aggregates payout KPI totals per currency cleanly (zero mixed-currency math). */
  async aggregateKpis(gymId: string, branchId?: string, month?: string): Promise<RawPayoutKpiCurrencyRow[]> {
    const params: unknown[] = [gymId];
    const where: string[] = ['p."gym_id" = $1::uuid', 'p."deleted_at" IS NULL'];
    if (branchId) { params.push(branchId); where.push(`p."branch_id" = $${params.length}::uuid`); }
    if (month) { params.push(month); where.push(`p."period_month" = $${params.length}`); }
    const sql = `
      SELECT p."currency",
             COALESCE(SUM(p."gross_revenue_minor"), 0)::bigint::text AS "gross_revenue_minor",
             COALESCE(SUM(p."staff_payroll_minor"), 0)::bigint::text AS "staff_payroll_minor",
             COALESCE(SUM(p."operational_expenses_minor"), 0)::bigint::text AS "operational_expenses_minor",
             COALESCE(SUM(p."platform_fee_minor"), 0)::bigint::text AS "platform_fee_minor",
             COALESCE(SUM(p."net_profit_minor"), 0)::bigint::text AS "net_profit_minor",
             COUNT(*) FILTER (WHERE p."status" = 'PENDING')::int AS "pending_count"
      FROM "payouts" p
      WHERE ${where.join(' AND ')}
      GROUP BY p."currency"`;
    return this.withRunner(async (q) => extractReturningRows<RawPayoutKpiCurrencyRow>(await q(sql, params)));
  }
}
