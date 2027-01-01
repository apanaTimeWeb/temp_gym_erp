// RESPONSIBILITY: Rule 118 P&L-parity read-only TENANT_DB repository aggregating payments, refunds, payrolls, approved expenses, and branch refs.
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { PNL_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-constants/admin-finance-profit-and-loss-report.constants';

import type {
  PnLBranchRefView,
  PnLReportRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-types/admin-finance-profit-and-loss-report.types';

/** Read-only repository powering P&L report statement and local branch references. */
@Injectable()
export class AdminFinanceProfitAndLossReportReadRepository {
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
      return row?.business_timezone?.trim() || PNL_REPORT_DEFAULTS.TIMEZONE;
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

  async listBranchReferences(gymId: string): Promise<PnLBranchRefView[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<PnLBranchRefView>(
        await runner.query(
          `SELECT "id", "name", "code" FROM "branches" WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL ORDER BY "name" ASC`,
          [gymId],
        ),
      );
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchPnLRows(
    gymId: string,
    input: { from: string; to: string; fromMonth: string; toMonth: string; timezone: string; branchId?: string },
  ): Promise<PnLReportRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          b."id" AS "gym_id",
          b."name" AS "gym_name",
          COALESCE((
            SELECT p."currency" FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
            ORDER BY p."created_at" DESC LIMIT 1
          ), $8) AS "currency",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date) AS "gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            WHERE r."gym_id" = $1::uuid AND r."branch_id" = b."id" AND r."deleted_at" IS NULL
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date) AS "refunds_minor",
          (SELECT COALESCE(SUM(ms."paid_minor"), 0)::text FROM "member_subscriptions" ms
            WHERE ms."gym_id" = $1::uuid AND ms."branch_id" = b."id" AND ms."deleted_at" IS NULL
              AND ms."status" IN ('ACTIVE'::"member_subs_status_enum", 'FROZEN'::"member_subs_status_enum", 'EXPIRED'::"member_subs_status_enum")
              AND ms."start_date" BETWEEN $3::date AND $4::date) AS "membership_revenue_minor",
          (SELECT COALESCE(SUM(so."total_minor"), 0)::text FROM "store_orders" so
            WHERE so."gym_id" = $1::uuid AND so."branch_id" = b."id" AND so."deleted_at" IS NULL
              AND so."status" = 'PAID'::"store_orders_status_enum"
              AND (so."created_at" AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date) AS "store_revenue_minor",
          (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
              AND pr."period_month" BETWEEN $5 AND $6) AS "staff_cost_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
              AND e."status" = 'APPROVED'::"expenses_status_enum"
              AND e."expense_date" BETWEEN $3::date AND $4::date
              AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%') AS "operational_cost_minor"
        FROM "branches" b
        WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL
        ORDER BY b."name" ASC
      `;
      const rows = extractReturningRows<Record<string, string>>(
        await runner.query(sql, [
          gymId,
          input.branchId ?? null,
          input.from,
          input.to,
          input.fromMonth,
          input.toMonth,
          input.timezone,
          PNL_REPORT_DEFAULTS.CURRENCY,
        ]),
      );
      return rows.map((r) => ({
        gymId: String(r['gym_id'] ?? ''),
        gymName: String(r['gym_name'] ?? ''),
        currency: String(r['currency'] || PNL_REPORT_DEFAULTS.CURRENCY),
        grossRevenueMinor: String(r['gross_revenue_minor'] ?? '0'),
        refundsMinor: String(r['refunds_minor'] ?? '0'),
        membershipRevenueMinor: String(r['membership_revenue_minor'] ?? '0'),
        storeRevenueMinor: String(r['store_revenue_minor'] ?? '0'),
        staffCostMinor: String(r['staff_cost_minor'] ?? '0'),
        operationalCostMinor: String(r['operational_cost_minor'] ?? '0'),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
