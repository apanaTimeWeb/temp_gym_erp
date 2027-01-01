// RESPONSIBILITY: Read-only TENANT_DB repository executing fan-out-free LATERAL branch comparison aggregates (Rules 7, 39B, 70, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { GYMS_COMPARISON_DEFAULTS } from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-constants/admin-gyms-comparison.constants';

import type {
  GymsComparisonRawRow,
  GymsComparisonWindow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-types/admin-gyms-comparison.types';

/** Read-only repository benchmarking branches inside verified gymId (zero sibling imports). */
@Injectable()
export class AdminGymsComparisonReadRepository {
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
      return row?.business_timezone?.trim() || GYMS_COMPARISON_DEFAULTS.TIMEZONE;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchComparisonBranches(
    gymId: string,
    w: GymsComparisonWindow,
    search?: string,
  ): Promise<GymsComparisonRawRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_REPORT_MS}`);
      const sql = `
        SELECT
          b."id", b."code", b."name", b."address", b."city", b."state",
          b."is_active", b."opening_time", b."closing_time", b."max_capacity", b."currency",
          rev."gross_revenue_minor", ref."refunds_minor", exp."approved_expenses_minor",
          pay."paid_payroll_minor", mem."active_members_count", stf."staff_count", eq."equipment_count", occ."current_occupancy"
        FROM "branches" b
        LEFT JOIN LATERAL (
          SELECT COALESCE(SUM(p."amount_minor"), 0)::bigint::text AS "gross_revenue_minor"
          FROM "payments" p
          WHERE p."gym_id" = b."gym_id" AND p."branch_id" = b."id" AND p."deleted_at" IS NULL
            AND p."currency" = b."currency"
            AND p."status" IN ('PAID'::"payments_status_enum", 'COMPLETED'::"payments_status_enum", 'SETTLED'::"payments_status_enum")
            AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE b."timezone")::date BETWEEN $2::date AND $3::date
        ) rev ON true
        LEFT JOIN LATERAL (
          SELECT COALESCE(SUM(r."amount_minor"), 0)::bigint::text AS "refunds_minor"
          FROM "payment_refunds" r
          WHERE r."gym_id" = b."gym_id" AND r."branch_id" = b."id" AND r."deleted_at" IS NULL
            AND r."currency" = b."currency"
            AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
            AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE b."timezone")::date BETWEEN $2::date AND $3::date
        ) ref ON true
        LEFT JOIN LATERAL (
          SELECT COALESCE(SUM(e."amount_minor"), 0)::bigint::text AS "approved_expenses_minor"
          FROM "expenses" e
          WHERE e."gym_id" = b."gym_id" AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
            AND e."currency" = b."currency"
            AND e."status" = 'APPROVED'::"expenses_status_enum"
            AND e."expense_date" BETWEEN $2::date AND $3::date
        ) exp ON true
        LEFT JOIN LATERAL (
          SELECT COALESCE(SUM(pr."paid_minor"), 0)::bigint::text AS "paid_payroll_minor"
          FROM "payrolls" pr
          WHERE pr."gym_id" = b."gym_id" AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL
            AND pr."currency" = b."currency"
            AND pr."period_month" BETWEEN $4::text AND $5::text
        ) pay ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS "active_members_count"
          FROM "members" m
          WHERE m."gym_id" = b."gym_id" AND m."branch_id" = b."id" AND m."deleted_at" IS NULL
            AND m."status" = 'ACTIVE'::"members_status_enum"
        ) mem ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(DISTINCT bs."staff_id")::int AS "staff_count"
          FROM "branch_staff" bs
          INNER JOIN "staff" s ON s."id" = bs."staff_id" AND s."gym_id" = bs."gym_id"
          WHERE bs."gym_id" = b."gym_id" AND bs."branch_id" = b."id" AND bs."deleted_at" IS NULL
            AND s."deleted_at" IS NULL AND s."status" <> 'TERMINATED'::"staff_status_enum"
        ) stf ON true
        LEFT JOIN LATERAL (
          SELECT COALESCE(SUM(e."quantity"), 0)::int AS "equipment_count"
          FROM "equipment" e
          WHERE e."gym_id" = b."gym_id" AND e."branch_id" = b."id" AND e."deleted_at" IS NULL
            AND e."status" <> 'RETIRED'::"equipment_status_enum"
        ) eq ON true
        LEFT JOIN LATERAL (
          SELECT COUNT(*)::int AS "current_occupancy"
          FROM "attendance_records" ar
          WHERE ar."gym_id" = b."gym_id" AND ar."branch_id" = b."id" AND ar."deleted_at" IS NULL
            AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum"
            AND ar."status" IN ('PRESENT'::"attend_status_enum", 'LATE'::"attend_status_enum")
            AND ar."attendance_date" = (NOW() AT TIME ZONE b."timezone")::date
            AND ar."check_out_at" IS NULL
        ) occ ON true
        WHERE b."gym_id" = $1::uuid AND b."deleted_at" IS NULL
          AND ($6::text IS NULL OR b."name" ILIKE '%' || $6 || '%' ESCAPE '\\' OR b."code" ILIKE '%' || $6 || '%' ESCAPE '\\' OR COALESCE(b."city", '') ILIKE '%' || $6 || '%' ESCAPE '\\')
        ORDER BY b."name" ASC, b."id" ASC
      `;
      const trimmedSearch = search?.trim();
      const escapedSearch = trimmedSearch ? trimmedSearch.replace(/[\\%_]/g, '\\$&') : null;
      const rows = extractReturningRows<Record<string, unknown>>(
        await runner.query(sql, [gymId, w.startDate, w.endDate, w.fromMonth, w.toMonth, escapedSearch]),
      );
      return rows.map((r) => ({
        id: String(r['id'] ?? ''),
        code: String(r['code'] ?? ''),
        name: String(r['name'] ?? ''),
        address: (r['address'] as string | null) ?? null,
        city: (r['city'] as string | null) ?? null,
        state: (r['state'] as string | null) ?? null,
        isActive: Boolean(r['is_active']),
        openingTime: (r['opening_time'] as string | null) ?? null,
        closingTime: (r['closing_time'] as string | null) ?? null,
        maxCapacity: r['max_capacity'] === null || r['max_capacity'] === undefined ? null : Number(r['max_capacity']),
        currency: String(r['currency'] || GYMS_COMPARISON_DEFAULTS.CURRENCY),
        grossRevenueMinor: String(r['gross_revenue_minor'] ?? '0'),
        refundsMinor: String(r['refunds_minor'] ?? '0'),
        approvedExpensesMinor: String(r['approved_expenses_minor'] ?? '0'),
        paidPayrollMinor: String(r['paid_payroll_minor'] ?? '0'),
        activeMembersCount: Number(r['active_members_count'] ?? 0),
        staffCount: Number(r['staff_count'] ?? 0),
        equipmentCount: Number(r['equipment_count'] ?? 0),
        currentOccupancy: Number(r['current_occupancy'] ?? 0),
      }));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
