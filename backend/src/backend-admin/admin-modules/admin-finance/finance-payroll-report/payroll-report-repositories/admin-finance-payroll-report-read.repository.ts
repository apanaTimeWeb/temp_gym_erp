// RESPONSIBILITY: Read-only TENANT_DB repository aggregating payrolls, staff, and disbursed salary_advances per branch (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { PAYROLL_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-constants/admin-finance-payroll-report.constants';

import type {
  PayrollBranchRefView,
  PayrollReportRawRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-types/admin-finance-payroll-report.types';

/** Read-only repository powering payroll report summary and local branch reference lookups. */
@Injectable()
export class AdminFinancePayrollReportReadRepository {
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
      return row?.business_timezone?.trim() || PAYROLL_REPORT_DEFAULTS.TIMEZONE;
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

  async listBranchReferences(gymId: string): Promise<PayrollBranchRefView[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return extractReturningRows<PayrollBranchRefView>(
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

  async fetchPayrollSummary(
    gymId: string,
    input: { from: string; to: string; fromMonth: string; toMonth: string; timezone: string; branchId?: string },
  ): Promise<PayrollReportRawRow[]> {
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
            SELECT pr."currency" FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
            ORDER BY pr."created_at" DESC LIMIT 1
          ), $8) AS "currency",
          (SELECT COUNT(*)::int FROM "staff" s
            WHERE s."gym_id" = $1::uuid AND s."primary_branch_id" = b."id" AND s."deleted_at" IS NULL
              AND s."status" = 'ACTIVE'::"staff_status_enum") AS "total_staff",
          (SELECT COALESCE(SUM(pr."total_minor"), 0)::text FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
              AND pr."period_month" BETWEEN $3 AND $4) AS "total_payroll_minor",
          (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
              AND pr."period_month" BETWEEN $3 AND $4) AS "paid_minor",
          (SELECT COALESCE(SUM(pr."pending_minor"), 0)::text FROM "payrolls" pr
            WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
              AND pr."period_month" BETWEEN $3 AND $4) AS "pending_minor",
          (SELECT COALESCE(SUM(sa."amount_minor"), 0)::text FROM "salary_advances" sa
            WHERE sa."gym_id" = $1::uuid AND sa."branch_id" = b."id" AND sa."deleted_at" IS NULL
              AND sa."status" IN ('APPROVED'::"salary_advances_status_enum", 'DISBURSED'::"salary_advances_status_enum")
              AND (sa."created_at" AT TIME ZONE $7)::date BETWEEN $5::date AND $6::date) AS "advances_minor"
        FROM "branches" b
        WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL
        ORDER BY b."name" ASC
      `;
      const rows = extractReturningRows<Record<string, string | number>>(
        await runner.query(sql, [
          gymId,
          input.branchId ?? null,
          input.fromMonth,
          input.toMonth,
          input.from,
          input.to,
          input.timezone,
          PAYROLL_REPORT_DEFAULTS.CURRENCY,
        ]),
      );
      return rows.map((r) => ({
        gymId: String(r['gym_id'] ?? ''),
        gymName: String(r['gym_name'] ?? ''),
        currency: String(r['currency'] || PAYROLL_REPORT_DEFAULTS.CURRENCY),
        totalStaff: Number(r['total_staff'] ?? 0),
        totalPayrollMinor: String(r['total_payroll_minor'] ?? '0'),
        paidMinor: String(r['paid_minor'] ?? '0'),
        pendingMinor: String(r['pending_minor'] ?? '0'),
        advancesMinor: String(r['advances_minor'] ?? '0'),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
