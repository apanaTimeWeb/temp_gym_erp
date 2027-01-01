// RESPONSIBILITY: Parameterized read-only TENANT_DB queries for sales overview revenue, member growth, branch guard, and tenant timezone (Rules 7, 39B, 70, 109, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero N+1).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { SALES_OVERVIEW_LIMITS } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';

import type {
  RawCurrencyTotalRow,
  RawMemberBucketRow,
  RawPaymentBucketRow,
  SalesBucketGranularity,
  SalesDateWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-types/admin-sales-overview.types';

function bucketSql(expr: string, granularity: SalesBucketGranularity): string {
  if (granularity === 'YEAR') return `TO_CHAR(date_trunc('year', ${expr})::date, 'YYYY-MM-DD')`;
  if (granularity === 'MONTH') return `TO_CHAR(date_trunc('month', ${expr})::date, 'YYYY-MM-DD')`;
  return `TO_CHAR(${expr}, 'YYYY-MM-DD')`;
}

/** Read-only repository for `GET /api/v1/admin/sales/overview` series and currency rollups. */
@Injectable()
export class AdminSalesOverviewReadRepository {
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

  async getTenantTimezone(gymId: string): Promise<string> {
    const sql = `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY ("setting_key" = 'general') DESC, "updated_at" DESC LIMIT 1`;
    return this.withRunner(async (q) => {
      const row = extractReturningRows<{ business_timezone: string }>(await q(sql, [gymId]))[0];
      return row?.business_timezone || SALES_OVERVIEW_LIMITS.DEFAULT_TIMEZONE;
    });
  }

  /** Aggregates settled payment totals per ISO-4217 currency inside tenant-timezone date window. */
  async queryCurrencyTotals(gymId: string, window: SalesDateWindow, branchId?: string, currency?: string): Promise<RawCurrencyTotalRow[]> {
    const params: unknown[] = [gymId, window.timezone, window.startDate, window.endDate];
    const where = [
      'p."gym_id" = $1::uuid',
      'p."deleted_at" IS NULL',
      `p."status" IN ('PAID', 'COMPLETED', 'SETTLED')`,
      `(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $2)::date BETWEEN $3::date AND $4::date`,
    ];
    if (branchId) { params.push(branchId); where.push(`p."branch_id" = $${params.length}::uuid`); }
    if (currency) { params.push(currency); where.push(`p."currency" = $${params.length}`); }
    const sql = `
      SELECT p."currency",
             COALESCE(SUM(p."amount_minor"), 0)::bigint::text AS "revenue_minor",
             COUNT(*)::int AS "transaction_count"
      FROM "payments" p
      WHERE ${where.join(' AND ')}
      GROUP BY p."currency"
      ORDER BY SUM(p."amount_minor") DESC, p."currency" ASC`;
    return this.withRunner(async (q) => extractReturningRows<RawCurrencyTotalRow>(await q(sql, params)));
  }

  /** Queries settled payment revenue buckets strictly for one ISO-4217 currency. */
  async queryPaymentBuckets(gymId: string, window: SalesDateWindow, currency: string, branchId?: string): Promise<RawPaymentBucketRow[]> {
    const params: unknown[] = [gymId, window.timezone, window.startDate, window.endDate, currency];
    const dateExpr = `(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $2)::date`;
    const where = [
      'p."gym_id" = $1::uuid',
      'p."deleted_at" IS NULL',
      `p."status" IN ('PAID', 'COMPLETED', 'SETTLED')`,
      `${dateExpr} BETWEEN $3::date AND $4::date`,
      'p."currency" = $5',
    ];
    if (branchId) { params.push(branchId); where.push(`p."branch_id" = $${params.length}::uuid`); }
    const bucket = bucketSql(dateExpr, window.granularity);
    const sql = `
      SELECT ${bucket} AS "bucket_date",
             COALESCE(SUM(p."amount_minor"), 0)::bigint::text AS "revenue_minor"
      FROM "payments" p
      WHERE ${where.join(' AND ')}
      GROUP BY 1
      ORDER BY 1 ASC`;
    return this.withRunner(async (q) => extractReturningRows<RawPaymentBucketRow>(await q(sql, params)));
  }

  /** Queries real new-member count buckets inside tenant-timezone date window. */
  async queryMemberBuckets(gymId: string, window: SalesDateWindow, branchId?: string): Promise<RawMemberBucketRow[]> {
    const params: unknown[] = [gymId, window.timezone, window.startDate, window.endDate];
    const dateExpr = `COALESCE(m."joined_date", (m."created_at" AT TIME ZONE $2)::date)`;
    const where = ['m."gym_id" = $1::uuid', 'm."deleted_at" IS NULL', `${dateExpr} BETWEEN $3::date AND $4::date`];
    if (branchId) { params.push(branchId); where.push(`m."branch_id" = $${params.length}::uuid`); }
    const bucket = bucketSql(dateExpr, window.granularity);
    const sql = `
      SELECT ${bucket} AS "bucket_date",
             COUNT(*)::int AS "new_members"
      FROM "members" m
      WHERE ${where.join(' AND ')}
      GROUP BY 1
      ORDER BY 1 ASC`;
    return this.withRunner(async (q) => extractReturningRows<RawMemberBucketRow>(await q(sql, params)));
  }
}
