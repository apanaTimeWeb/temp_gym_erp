// RESPONSIBILITY: Concern-split read-only TENANT_DB repository for per-method and time-series revenue breakdowns (Rules 7, 118).
// FLOW: QueryService -> BreakdownRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  FinanceSummaryDateWindow,
  FinanceSummaryMethodRawRow,
  FinanceSummarySeriesRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';

/** Read-only repository keeping all 6 payment_method enum values separate per Rule 118. */
@Injectable()
export class AdminFinanceSummaryBreakdownRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async fetchRevenueByMethod(
    gymId: string,
    w: FinanceSummaryDateWindow,
    branchId?: string,
    currency?: string,
  ): Promise<FinanceSummaryMethodRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows = extractReturningRows<Record<string, string | number>>(
        await runner.query(
          `SELECT
             p."method"::text AS "method",
             COALESCE(SUM(p."amount_minor"), 0)::text AS "amount_minor",
             COUNT(*)::int AS "count"
           FROM "payments" p
           WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
             AND ($6::text IS NULL OR p."currency" = $6)
             AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
             AND ($3::date IS NULL OR (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date)
           GROUP BY p."method"
           ORDER BY SUM(p."amount_minor") DESC, p."method" ASC`,
          [gymId, branchId ?? null, w.periodStart, w.periodEnd, w.timezone, currency ?? null],
        ),
      );
      return rows.map((r) => ({
        method: String(r['method'] ?? ''),
        amountMinor: String(r['amount_minor'] ?? '0'),
        count: Number(r['count'] ?? 0),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchTimeSeries(
    gymId: string,
    w: FinanceSummaryDateWindow,
    branchId?: string,
    currency?: string,
  ): Promise<FinanceSummarySeriesRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      if (w.isAllTime) {
        const truncUnit = w.bucket === 'year' ? 'year' : 'month';
        const fmt = w.bucket === 'year' ? 'YYYY' : 'YYYY-MM';
        const rows = extractReturningRows<Record<string, string>>(
          await runner.query(
            `WITH buckets AS (
               SELECT DISTINCT date_trunc('${truncUnit}', (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3)::date)::date AS "bucket"
               FROM "payments" p
               WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
                 AND ($4::text IS NULL OR p."currency" = $4)
                 AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
               UNION
               SELECT DISTINCT date_trunc('${truncUnit}', (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3)::date)::date AS "bucket"
               FROM "payment_refunds" r
               WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
                 AND ($4::text IS NULL OR r."currency" = $4)
                 AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
             )
             SELECT
               to_char(b."bucket", '${fmt}') AS "month",
               (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
                 WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
                   AND ($4::text IS NULL OR p."currency" = $4)
                   AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
                   AND date_trunc('${truncUnit}', (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3)::date)::date = b."bucket") AS "gross_revenue_minor",
               (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
                 INNER JOIN "payments" p ON p."id" = r."payment_id" AND p."gym_id" = r."gym_id" AND p."deleted_at" IS NULL
                 WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
                   AND ($4::text IS NULL OR r."currency" = $4)
                   AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
                   AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
                   AND date_trunc('${truncUnit}', (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $3)::date)::date = b."bucket") AS "refunds_minor"
             FROM buckets b
             ORDER BY b."bucket" ASC`,
            [gymId, branchId ?? null, w.timezone, currency ?? null],
          ),
        );
        return rows.map((r) => ({
          month: String(r['month'] ?? ''),
          grossRevenueMinor: String(r['gross_revenue_minor'] ?? '0'),
          refundsMinor: String(r['refunds_minor'] ?? '0'),
        }));
      }

      const rows = extractReturningRows<Record<string, string>>(
        await runner.query(
          `WITH months AS (
             SELECT generate_series(date_trunc('month', $3::date), date_trunc('month', $4::date), interval '1 month')::date AS "month_start"
           )
           SELECT
             to_char(m."month_start", 'YYYY-MM') AS "month",
             (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
               WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
                 AND ($6::text IS NULL OR p."currency" = $6)
                 AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
                 AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
                 AND date_trunc('month', (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date)::date = m."month_start") AS "gross_revenue_minor",
             (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
               INNER JOIN "payments" p ON p."id" = r."payment_id" AND p."gym_id" = r."gym_id" AND p."deleted_at" IS NULL
               WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
                 AND ($6::text IS NULL OR r."currency" = $6)
                 AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
                 AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
                 AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
                 AND date_trunc('month', (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $5)::date)::date = m."month_start") AS "refunds_minor"
           FROM months m
           ORDER BY m."month_start" ASC`,
          [gymId, branchId ?? null, w.periodStart, w.periodEnd, w.timezone, currency ?? null],
        ),
      );
      return rows.map((r) => ({
        month: String(r['month'] ?? ''),
        grossRevenueMinor: String(r['gross_revenue_minor'] ?? '0'),
        refundsMinor: String(r['refunds_minor'] ?? '0'),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
