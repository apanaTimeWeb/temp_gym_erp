// RESPONSIBILITY: Read-only TENANT_DB repository for tenant timezone, branch refs, gym revenue, and operational KPIs (Rules 7, 39B, 70, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { REV_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-constants/admin-finance-revenue-report.constants';

import type {
  RevenueBranchRefView,
  RevenueByGymRawRow,
  RevenueDateWindow,
  RevenueKpisRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-types/admin-finance-revenue-report.types';

/** Read-only repository powering branch revenue attribution and headline KPIs. */
@Injectable()
export class AdminFinanceRevenueReportReadRepository {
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
      return row?.business_timezone?.trim() || REV_REPORT_DEFAULTS.TIMEZONE;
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

  async listBranchReferences(gymId: string): Promise<RevenueBranchRefView[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<RevenueBranchRefView>(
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

  async fetchRevenueByGym(gymId: string, w: RevenueDateWindow, branchId?: string): Promise<RevenueByGymRawRow[]> {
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
          ), $10) AS "currency",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $9)::date BETWEEN $3::date AND $4::date) AS "gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            WHERE r."gym_id" = $1::uuid AND r."branch_id" = b."id" AND r."deleted_at" IS NULL
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $9)::date BETWEEN $3::date AND $4::date) AS "refunds_minor",
          (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p
            WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
              AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
              AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $9)::date BETWEEN $5::date AND $6::date) AS "prev_gross_revenue_minor",
          (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r
            WHERE r."gym_id" = $1::uuid AND r."branch_id" = b."id" AND r."deleted_at" IS NULL
              AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
              AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $9)::date BETWEEN $5::date AND $6::date) AS "prev_refunds_minor",
          (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e
            WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
              AND e."status" = 'APPROVED'::"expenses_status_enum" AND e."expense_date" BETWEEN $3::date AND $4::date
              AND UPPER(e."category") NOT LIKE '%SALAR%' AND UPPER(e."category") NOT LIKE '%PAYROLL%') AS "approved_expenses_minor",
          (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
              AND pr."period_month" BETWEEN $7 AND $8) AS "paid_payroll_minor"
        FROM "branches" b
        WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL
        ORDER BY b."name" ASC
      `;
      const rows = extractReturningRows<Record<string, string>>(
        await runner.query(sql, [
          gymId, branchId ?? null, w.from, w.to, w.prevFrom, w.prevTo, w.fromMonth, w.toMonth, w.timezone, REV_REPORT_DEFAULTS.CURRENCY,
        ]),
      );
      return rows.map((r) => ({
        gymId: String(r['gym_id'] ?? ''),
        gymName: String(r['gym_name'] ?? ''),
        currency: String(r['currency'] || REV_REPORT_DEFAULTS.CURRENCY),
        grossRevenueMinor: String(r['gross_revenue_minor'] ?? '0'),
        refundsMinor: String(r['refunds_minor'] ?? '0'),
        prevGrossRevenueMinor: String(r['prev_gross_revenue_minor'] ?? '0'),
        prevRefundsMinor: String(r['prev_refunds_minor'] ?? '0'),
        approvedExpensesMinor: String(r['approved_expenses_minor'] ?? '0'),
        paidPayrollMinor: String(r['paid_payroll_minor'] ?? '0'),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchOperationalKpis(gymId: string, w: RevenueDateWindow, branchId?: string): Promise<RevenueKpisRawRow> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          (SELECT COUNT(*)::int FROM "members" m
            WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL) AS "total_members",
          (SELECT COUNT(*)::int FROM "members" m
            WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL
              AND (m."created_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date) AS "new_members",
          COALESCE((
            SELECT ROUND(
              (COUNT(*) FILTER (WHERE ar."status" IN ('PRESENT'::"attend_status_enum", 'LATE'::"attend_status_enum"))::numeric / NULLIF(COUNT(*), 0)) * 100,
              1
            )::float8
            FROM "attendance_records" ar
            WHERE ar."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ar."branch_id" = $2::uuid) AND ar."deleted_at" IS NULL
              AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum"
              AND ar."attendance_date" BETWEEN $3::date AND $4::date
          ), 0)::float8 AS "avg_attendance_rate"
      `;
      const row = extractReturningRows<Record<string, number>>(
        await runner.query(sql, [gymId, branchId ?? null, w.from, w.to, w.timezone]),
      )[0] ?? {};
      return {
        currency: REV_REPORT_DEFAULTS.CURRENCY,
        totalMembers: Number(row['total_members'] ?? 0),
        newMembers: Number(row['new_members'] ?? 0),
        avgAttendanceRate: Number(row['avg_attendance_rate'] ?? 0),
      };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
