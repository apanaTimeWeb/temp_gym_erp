// RESPONSIBILITY: Rule 118 P&L-parity read-only TENANT_DB repository returning per-branch revenue/expense breakdowns (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { BRANCH_PNL_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-constants/admin-finance-branch-profit-and-loss.constants';

import type {
  BranchPnlDateWindow,
  BranchPnlRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-branch-profit-and-loss/branch-profit-and-loss-types/admin-finance-branch-profit-and-loss.types';

/** Read-only repository computing exact per-branch P&L metrics under Rule 118 status parity. */
@Injectable()
export class AdminFinanceBranchProfitAndLossReadRepository {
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
      return row?.business_timezone?.trim() || BRANCH_PNL_DEFAULTS.TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchBranchPnlRows(gymId: string, window: BranchPnlDateWindow): Promise<BranchPnlRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          b."id" AS "branch_id",
          b."name" AS "branch_name",
          b."city" AS "location",
          COALESCE((
            SELECT p."currency" FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
            ORDER BY p."created_at" DESC LIMIT 1
          ), $7) AS "currency",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $6)::date BETWEEN $2::date AND $3::date) AS "gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            WHERE r."gym_id" = $1::uuid AND r."branch_id" = b."id" AND r."deleted_at" IS NULL
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $6)::date BETWEEN $2::date AND $3::date) AS "refunds_minor",
          ((SELECT COALESCE(SUM(e."amount_minor"), 0) FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
              AND e."status" = 'APPROVED'::"expenses_status_enum"
              AND e."expense_date" BETWEEN $2::date AND $3::date
              AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%')
           + (SELECT COALESCE(SUM(pr."paid_minor"), 0) FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
              AND pr."period_month" BETWEEN to_char($2::date, 'YYYY-MM') AND to_char($3::date, 'YYYY-MM')))::text AS "expenses_minor",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $6)::date BETWEEN $4::date AND $5::date) AS "prev_gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            WHERE r."gym_id" = $1::uuid AND r."branch_id" = b."id" AND r."deleted_at" IS NULL
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $6)::date BETWEEN $4::date AND $5::date) AS "prev_refunds_minor",
          ((SELECT COALESCE(SUM(e."amount_minor"), 0) FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
              AND e."status" = 'APPROVED'::"expenses_status_enum"
              AND e."expense_date" BETWEEN $4::date AND $5::date
              AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%')
           + (SELECT COALESCE(SUM(pr."paid_minor"), 0) FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
              AND pr."period_month" BETWEEN to_char($4::date, 'YYYY-MM') AND to_char($5::date, 'YYYY-MM')))::text AS "prev_expenses_minor",
          (SELECT COALESCE(SUM(ms."paid_minor"), 0)::text FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ms."branch_id" = b."id" AND ms."deleted_at" IS NULL
              AND ms."status" IN ('ACTIVE'::"member_subs_status_enum", 'FROZEN'::"member_subs_status_enum", 'EXPIRED'::"member_subs_status_enum")
              AND ms."start_date" BETWEEN $2::date AND $3::date) AS "membership_minor",
          (SELECT COALESCE(SUM(pa."price_minor"), 0)::text FROM "pt_assignments" pa
            WHERE pa."gym_id" = $1::uuid AND pa."branch_id" = b."id" AND pa."deleted_at" IS NULL
              AND pa."status" IN ('ACTIVE'::"pt_assignments_status_enum", 'COMPLETED'::"pt_assignments_status_enum", 'EXPIRED'::"pt_assignments_status_enum")
              AND (pa."created_at" AT TIME ZONE $6)::date BETWEEN $2::date AND $3::date) AS "pt_minor",
          (SELECT COALESCE(SUM(so."total_minor"), 0)::text FROM "store_orders" so
            WHERE so."gym_id" = $1::uuid AND so."branch_id" = b."id" AND so."deleted_at" IS NULL
              AND so."status" = 'PAID'::"store_orders_status_enum"
              AND (so."created_at" AT TIME ZONE $6)::date BETWEEN $2::date AND $3::date) AS "products_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
              AND e."status" = 'APPROVED'::"expenses_status_enum" AND e."expense_date" BETWEEN $2::date AND $3::date
              AND UPPER(e."category") LIKE '%RENT%') AS "rent_minor",
          (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
              AND pr."period_month" BETWEEN to_char($2::date, 'YYYY-MM') AND to_char($3::date, 'YYYY-MM')) AS "salaries_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
              AND e."status" = 'APPROVED'::"expenses_status_enum" AND e."expense_date" BETWEEN $2::date AND $3::date
              AND (UPPER(e."category") LIKE '%UTIL%' OR UPPER(e."category") LIKE '%ELECTRIC%' OR UPPER(e."category") LIKE '%WATER%' OR UPPER(e."category") LIKE '%INTERNET%')) AS "utilities_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
              AND e."status" = 'APPROVED'::"expenses_status_enum" AND e."expense_date" BETWEEN $2::date AND $3::date
              AND (UPPER(e."category") LIKE '%MAINT%' OR UPPER(e."category") LIKE '%REPAIR%' OR UPPER(e."category") LIKE '%EQUIP%')) AS "maintenance_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
              AND e."status" = 'APPROVED'::"expenses_status_enum" AND e."expense_date" BETWEEN $2::date AND $3::date
              AND (UPPER(e."category") LIKE '%MARKET%' OR UPPER(e."category") LIKE '%PROMO%' OR UPPER(e."category") LIKE '%ADVERT%')) AS "marketing_minor"
        FROM "branches" b
        WHERE b."gym_id" = $1::uuid AND b."deleted_at" IS NULL
        ORDER BY b."name" ASC
      `;
      const rows = extractReturningRows<Record<string, string>>(
        await runner.query(sql, [
          gymId,
          window.startDate,
          window.endDate,
          window.prevStartDate,
          window.prevEndDate,
          window.timezone,
          BRANCH_PNL_DEFAULTS.CURRENCY,
        ]),
      );
      return rows.map((r) => ({
        branchId: String(r['branch_id'] ?? ''),
        branchName: String(r['branch_name'] ?? ''),
        location: String(r['location'] ?? ''),
        currency: String(r['currency'] || BRANCH_PNL_DEFAULTS.CURRENCY),
        grossRevenueMinor: String(r['gross_revenue_minor'] ?? '0'),
        refundsMinor: String(r['refunds_minor'] ?? '0'),
        expensesMinor: String(r['expenses_minor'] ?? '0'),
        prevGrossRevenueMinor: String(r['prev_gross_revenue_minor'] ?? '0'),
        prevRefundsMinor: String(r['prev_refunds_minor'] ?? '0'),
        prevExpensesMinor: String(r['prev_expenses_minor'] ?? '0'),
        membershipMinor: String(r['membership_minor'] ?? '0'),
        ptMinor: String(r['pt_minor'] ?? '0'),
        productsMinor: String(r['products_minor'] ?? '0'),
        rentMinor: String(r['rent_minor'] ?? '0'),
        salariesMinor: String(r['salaries_minor'] ?? '0'),
        utilitiesMinor: String(r['utilities_minor'] ?? '0'),
        maintenanceMinor: String(r['maintenance_minor'] ?? '0'),
        marketingMinor: String(r['marketing_minor'] ?? '0'),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
