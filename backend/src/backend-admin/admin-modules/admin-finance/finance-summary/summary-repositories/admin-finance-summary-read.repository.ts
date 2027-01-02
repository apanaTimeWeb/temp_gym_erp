// RESPONSIBILITY: Read-only TENANT_DB repository for tenant timezone, branch existence, and Rule 118 summary totals (Rules 7, 39B, 70, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { FIN_SUMMARY_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-constants/admin-finance-summary.constants';

import type {
  FinanceSummaryDateWindow,
  FinanceSummaryTotalsRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-types/admin-finance-summary.types';

/** Read-only repository computing headline finance summary totals strictly from TENANT_DB. */
@Injectable()
export class AdminFinanceSummaryReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const row = extractReturningRows<{ business_timezone: string }>(
        await runner.query(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`,
          [gymId],
        ),
      )[0];
      return row?.business_timezone?.trim() || FIN_SUMMARY_DEFAULTS.TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async existsBranch(gymId: string, branchId: string): Promise<boolean> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<{ ok: number }>(
        await runner.query(
          `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`,
          [gymId, branchId],
        ),
      ).length > 0;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchHeadlineTotals(
    gymId: string,
    w: FinanceSummaryDateWindow,
    branchId?: string,
  ): Promise<FinanceSummaryTotalsRawRow> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const currencyRows = extractReturningRows<{ currency: string; revenue_minor: string; transaction_count: number }>(
        await runner.query(
          `SELECT p."currency",
                  COALESCE(SUM(p."amount_minor"), 0)::text AS "revenue_minor",
                  COUNT(*)::int AS "transaction_count"
           FROM "payments" p
           WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
             AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
             AND ($3::date IS NULL OR (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date)
           GROUP BY p."currency"
           ORDER BY SUM(p."amount_minor") DESC, p."currency" ASC`,
          [gymId, branchId ?? null, w.periodStart, w.periodEnd, w.timezone],
        ),
      );
      const activeCurrency = currencyRows[0]?.currency?.trim() || FIN_SUMMARY_DEFAULTS.CURRENCY;
      const sql = `
        SELECT
          $8::text AS "currency",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
              AND p."currency" = $8
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")) AS "total_gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            INNER JOIN "payments" p ON p."id" = r."payment_id" AND p."gym_id" = r."gym_id" AND p."deleted_at" IS NULL
            WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
              AND r."currency" = $8
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")) AS "total_refunds_minor",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
              AND p."currency" = $8
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND ($3::date IS NULL OR (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date)) AS "period_gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            INNER JOIN "payments" p ON p."id" = r."payment_id" AND p."gym_id" = r."gym_id" AND p."deleted_at" IS NULL
            WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
              AND r."currency" = $8
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND ($3::date IS NULL OR (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date)) AS "period_refunds_minor",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
              AND p."currency" = $8
              AND p."status" IN ('PENDING'::"payments_status_enum", 'PARTIAL'::"payments_status_enum")) AS "pending_amount_minor",
          (SELECT COUNT(*)::int FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL
              AND p."currency" = $8
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")) AS "total_payments",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL
              AND e."currency" = $8
              AND e."status" = 'APPROVED'::"expenses_status_enum"
              AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%') AS "total_approved_expenses_minor",
          (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND ($2::uuid IS NULL OR pr."branch_id" = $2::uuid) AND pr."deleted_at" IS NULL
              AND pr."currency" = $8) AS "total_paid_payroll_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL
              AND e."currency" = $8
              AND e."status" = 'APPROVED'::"expenses_status_enum"
              AND ($3::date IS NULL OR e."expense_date" BETWEEN $3::date AND $4::date)
              AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%') AS "period_approved_expenses_minor",
          (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND ($2::uuid IS NULL OR pr."branch_id" = $2::uuid) AND pr."deleted_at" IS NULL
              AND pr."currency" = $8
              AND ($5::text IS NULL OR pr."period_month" BETWEEN $5::text AND $6::text)) AS "period_paid_payroll_minor",
          (
            EXISTS (SELECT 1 FROM "payment_refunds" r
              WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL
                AND r."currency" <> $8 AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
                AND ($3::date IS NULL OR (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date))
            OR EXISTS (SELECT 1 FROM "expenses" e
              WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL
                AND e."currency" <> $8 AND e."status" = 'APPROVED'::"expenses_status_enum"
                AND ($3::date IS NULL OR e."expense_date" BETWEEN $3::date AND $4::date)
                AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%')
            OR EXISTS (SELECT 1 FROM "payrolls" pr
              WHERE pr."gym_id" = $1::uuid AND ($2::uuid IS NULL OR pr."branch_id" = $2::uuid) AND pr."deleted_at" IS NULL
                AND pr."currency" <> $8
                AND ($5::text IS NULL OR pr."period_month" BETWEEN $5::text AND $6::text))
          ) AS "has_other_period_currency"
      `;
      const row = extractReturningRows<Record<string, string | number>>(
        await runner.query(sql, [
          gymId,
          branchId ?? null,
          w.periodStart,
          w.periodEnd,
          w.periodFromMonth,
          w.periodToMonth,
          w.timezone,
          activeCurrency,
        ]),
      )[0] ?? {};
      return {
        currency: activeCurrency,
        hasMixedCurrencies: currencyRows.length > 1 || Boolean(row['has_other_period_currency']),
        currencyTotals: currencyRows.map((c) => ({
          currency: String(c.currency),
          revenueMinor: String(c.revenue_minor ?? '0'),
          transactionCount: Number(c.transaction_count ?? 0),
        })),
        totalGrossRevenueMinor: String(row['total_gross_revenue_minor'] ?? '0'),
        totalRefundsMinor: String(row['total_refunds_minor'] ?? '0'),
        periodGrossRevenueMinor: String(row['period_gross_revenue_minor'] ?? '0'),
        periodRefundsMinor: String(row['period_refunds_minor'] ?? '0'),
        pendingAmountMinor: String(row['pending_amount_minor'] ?? '0'),
        totalPayments: Number(row['total_payments'] ?? 0),
        totalApprovedExpensesMinor: String(row['total_approved_expenses_minor'] ?? '0'),
        totalPaidPayrollMinor: String(row['total_paid_payroll_minor'] ?? '0'),
        periodApprovedExpensesMinor: String(row['period_approved_expenses_minor'] ?? '0'),
        periodPaidPayrollMinor: String(row['period_paid_payroll_minor'] ?? '0'),
      };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
