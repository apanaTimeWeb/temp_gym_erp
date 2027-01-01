// RESPONSIBILITY: Read-only TENANT_DB repository for cross-domain executive snapshot, trends, and branch benchmarks (Rules 7, 39B, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { CROSS_DOMAIN_DEFAULTS } from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-constants/admin-reports-cross-domain-overview.constants';

import type {
  CrossDomainBranchRaw,
  CrossDomainMonthlyRaw,
  CrossDomainSnapshotRaw,
  CrossDomainWindow,
} from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-types/admin-reports-cross-domain-overview.types';

/** Read-only repository enforcing Rule 118 P&L parity and strict gym_id/branch_id isolation. */
@Injectable()
export class AdminReportsCrossDomainOverviewReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    return this.run(async (q) => {
      const row = extractReturningRows<{ business_timezone: string }>(
        await q(`SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`, [gymId]),
      )[0];
      return row?.business_timezone?.trim() || CROSS_DOMAIN_DEFAULTS.TIMEZONE;
    });
  }

  async existsBranch(gymId: string, branchId: string): Promise<boolean> {
    return this.run(async (q) => {
      return extractReturningRows<{ ok: number }>(
        await q(`SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`, [gymId, branchId]),
      ).length > 0;
    });
  }

  async fetchExecutiveSnapshot(gymId: string, w: CrossDomainWindow, branchId?: string): Promise<CrossDomainSnapshotRaw> {
    return this.run(async (q) => {
      const row = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT
            COALESCE((SELECT b."currency" FROM "branches" b WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL ORDER BY b."is_primary" DESC LIMIT 1), $8) AS "currency_code",
            (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL AND p."status" IN ('PAID'::"payments_status_enum",'COMPLETED'::"payments_status_enum",'SETTLED'::"payments_status_enum") AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date) AS "cur_gross",
            (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum",'DISBURSED'::"payment_refunds_status_enum") AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date) AS "cur_ref",
            (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL AND p."status" IN ('PAID'::"payments_status_enum",'COMPLETED'::"payments_status_enum",'SETTLED'::"payments_status_enum") AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $7)::date BETWEEN $5::date AND $6::date) AS "prev_gross",
            (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum",'DISBURSED'::"payment_refunds_status_enum") AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $7)::date BETWEEN $5::date AND $6::date) AS "prev_ref",
            (SELECT COUNT(*)::int FROM "members" m WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL AND m."status" = 'ACTIVE'::"members_status_enum") AS "active_members",
            (SELECT COUNT(*)::int FROM "members" m WHERE m."gym_id" = $1::uuid AND ($2::uuid IS NULL OR m."branch_id" = $2::uuid) AND m."deleted_at" IS NULL AND (m."created_at" AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date) AS "new_members",
            (SELECT COUNT(*)::int FROM "member_subscriptions" ms WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL AND ms."status" = 'CANCELLED'::"member_subs_status_enum" AND (ms."updated_at" AT TIME ZONE $7)::date BETWEEN $3::date AND $4::date) AS "cancelled_subs",
            COALESCE((SELECT ROUND((COUNT(*) FILTER (WHERE ar."status" IN ('PRESENT'::"attend_status_enum",'LATE'::"attend_status_enum"))::numeric / NULLIF(COUNT(*), 0)) * 100, 1)::float8 FROM "attendance_records" ar WHERE ar."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ar."branch_id" = $2::uuid) AND ar."deleted_at" IS NULL AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum" AND ar."attendance_date" BETWEEN $3::date AND $4::date), 0)::float8 AS "avg_checkin_pct",
            (SELECT EXTRACT(HOUR FROM (ar."check_in_at" AT TIME ZONE $7))::int FROM "attendance_records" ar WHERE ar."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ar."branch_id" = $2::uuid) AND ar."deleted_at" IS NULL AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum" AND ar."check_in_at" IS NOT NULL AND ar."attendance_date" BETWEEN $3::date AND $4::date GROUP BY 1 ORDER BY COUNT(*) DESC, 1 ASC LIMIT 1) AS "peak_hour",
            (SELECT COUNT(*)::int FROM "branches" b WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL) AS "total_facilities",
            (SELECT COUNT(*)::int FROM "branches" b WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL AND b."is_active" = true) AS "operating_facilities"`,
          [gymId, branchId ?? null, w.currentMonthStart, w.endDate, w.prevMonthStart, w.prevMonthEnd, w.timezone, CROSS_DOMAIN_DEFAULTS.CURRENCY],
        ),
      )[0] ?? {};
      return {
        currencyCode: String(row['currency_code'] || CROSS_DOMAIN_DEFAULTS.CURRENCY),
        currentGrossMinor: String(row['cur_gross'] ?? '0'),
        currentRefundsMinor: String(row['cur_ref'] ?? '0'),
        prevGrossMinor: String(row['prev_gross'] ?? '0'),
        prevRefundsMinor: String(row['prev_ref'] ?? '0'),
        activeMemberCount: Number(row['active_members'] ?? 0),
        newMembersCurrent: Number(row['new_members'] ?? 0),
        cancelledSubsCurrent: Number(row['cancelled_subs'] ?? 0),
        avgCheckInPercent: Number(row['avg_checkin_pct'] ?? 0),
        peakHour: row['peak_hour'] === null || row['peak_hour'] === undefined ? null : Number(row['peak_hour']),
        totalFacilities: Number(row['total_facilities'] ?? 0),
        operatingFacilities: Number(row['operating_facilities'] ?? 0),
      };
    });
  }

  async fetchMonthlyTrends(gymId: string, w: CrossDomainWindow, branchId?: string): Promise<CrossDomainMonthlyRaw[]> {
    return this.run(async (q) => {
      const rows = extractReturningRows<Record<string, unknown>>(
        await q(
          `WITH months AS (SELECT generate_series(date_trunc('month', $3::date), date_trunc('month', $4::date), interval '1 month')::date AS "m")
           SELECT to_char(m."m", 'YYYY-MM') AS "month",
             (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p WHERE p."gym_id" = $1::uuid AND ($2::uuid IS NULL OR p."branch_id" = $2::uuid) AND p."deleted_at" IS NULL AND p."status" IN ('PAID'::"payments_status_enum",'COMPLETED'::"payments_status_enum",'SETTLED'::"payments_status_enum") AND date_trunc('month', (COALESCE(p."paid_at", p."created_at") AT TIME ZONE $5)::date)::date = m."m") AS "gross",
             (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r WHERE r."gym_id" = $1::uuid AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid) AND r."deleted_at" IS NULL AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum",'DISBURSED'::"payment_refunds_status_enum") AND date_trunc('month', (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $5)::date)::date = m."m") AS "refunds",
             (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e WHERE e."gym_id" = $1::uuid AND ($2::uuid IS NULL OR e."branch_id" = $2::uuid) AND e."deleted_at" IS NULL AND e."status" = 'APPROVED'::"expenses_status_enum" AND date_trunc('month', e."expense_date")::date = m."m") AS "expenses",
             (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr WHERE pr."gym_id" = $1::uuid AND ($2::uuid IS NULL OR pr."branch_id" = $2::uuid) AND pr."deleted_at" IS NULL AND pr."period_month" = to_char(m."m", 'YYYY-MM')) AS "payroll",
             (SELECT COUNT(*)::int FROM "attendance_records" ar WHERE ar."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ar."branch_id" = $2::uuid) AND ar."deleted_at" IS NULL AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum" AND ar."status" IN ('PRESENT'::"attend_status_enum",'LATE'::"attend_status_enum") AND date_trunc('month', ar."attendance_date")::date = m."m") AS "check_ins",
             (SELECT COUNT(*)::int FROM "members" mem WHERE mem."gym_id" = $1::uuid AND ($2::uuid IS NULL OR mem."branch_id" = $2::uuid) AND mem."deleted_at" IS NULL AND date_trunc('month', (mem."created_at" AT TIME ZONE $5)::date)::date = m."m") AS "new_members",
             (SELECT COUNT(*)::int FROM "member_subscriptions" ms WHERE ms."gym_id" = $1::uuid AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid) AND ms."deleted_at" IS NULL AND ms."status" = 'CANCELLED'::"member_subs_status_enum" AND date_trunc('month', (ms."updated_at" AT TIME ZONE $5)::date)::date = m."m") AS "cancelled_subs"
           FROM months m ORDER BY m."m" ASC`,
          [gymId, branchId ?? null, w.startDate, w.endDate, w.timezone],
        ),
      );
      return rows.map((r) => ({
        month: String(r['month'] ?? ''),
        grossMinor: String(r['gross'] ?? '0'),
        refundsMinor: String(r['refunds'] ?? '0'),
        approvedExpensesMinor: String(r['expenses'] ?? '0'),
        paidPayrollMinor: String(r['payroll'] ?? '0'),
        checkIns: Number(r['check_ins'] ?? 0),
        newMembers: Number(r['new_members'] ?? 0),
        cancelledSubs: Number(r['cancelled_subs'] ?? 0),
      }));
    });
  }

  async fetchBranchBenchmarks(gymId: string, w: CrossDomainWindow, branchId?: string): Promise<CrossDomainBranchRaw[]> {
    return this.run(async (q) => {
      const month = w.currentMonthStart.slice(0, 7);
      const rows = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT b."id", b."name", COALESCE(b."max_capacity", 0)::int AS "max_capacity",
            (SELECT COALESCE(SUM(p."amount_minor"), 0)::text FROM "payments" p WHERE p."gym_id" = $1::uuid AND p."branch_id" = b."id" AND p."deleted_at" IS NULL AND p."status" IN ('PAID'::"payments_status_enum",'COMPLETED'::"payments_status_enum",'SETTLED'::"payments_status_enum") AND (COALESCE(p."paid_at", p."created_at") AT TIME ZONE b."timezone")::date BETWEEN $3::date AND $4::date) AS "gross",
            (SELECT COALESCE(SUM(r."amount_minor"), 0)::text FROM "payment_refunds" r WHERE r."gym_id" = $1::uuid AND r."branch_id" = b."id" AND r."deleted_at" IS NULL AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum",'DISBURSED'::"payment_refunds_status_enum") AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE b."timezone")::date BETWEEN $3::date AND $4::date) AS "refunds",
            (SELECT COALESCE(SUM(e."amount_minor"), 0)::text FROM "expenses" e WHERE e."gym_id" = $1::uuid AND e."branch_id" = b."id" AND e."deleted_at" IS NULL AND e."status" = 'APPROVED'::"expenses_status_enum" AND e."expense_date" BETWEEN $3::date AND $4::date) AS "expenses",
            (SELECT COALESCE(SUM(pr."paid_minor"), 0)::text FROM "payrolls" pr WHERE pr."gym_id" = $1::uuid AND pr."branch_id" = b."id" AND pr."deleted_at" IS NULL AND pr."period_month" = $5::text) AS "payroll",
            (SELECT COUNT(*)::int FROM "members" mem WHERE mem."gym_id" = $1::uuid AND mem."branch_id" = b."id" AND mem."deleted_at" IS NULL AND mem."status" = 'ACTIVE'::"members_status_enum") AS "active_members",
            (SELECT COUNT(*)::int FROM "members" mem WHERE mem."gym_id" = $1::uuid AND mem."branch_id" = b."id" AND mem."deleted_at" IS NULL AND (mem."created_at" AT TIME ZONE b."timezone")::date BETWEEN $3::date AND $4::date) AS "new_members",
            (SELECT COUNT(*)::int FROM "member_subscriptions" ms WHERE ms."gym_id" = $1::uuid AND ms."branch_id" = b."id" AND ms."deleted_at" IS NULL AND ms."status" = 'CANCELLED'::"member_subs_status_enum" AND (ms."updated_at" AT TIME ZONE b."timezone")::date BETWEEN $3::date AND $4::date) AS "cancelled_subs",
            (SELECT COUNT(*)::int FROM "attendance_records" ar WHERE ar."gym_id" = $1::uuid AND ar."branch_id" = b."id" AND ar."deleted_at" IS NULL AND ar."subject_type" = 'MEMBER'::"attend_subject_type_enum" AND ar."status" IN ('PRESENT'::"attend_status_enum",'LATE'::"attend_status_enum") AND ar."attendance_date" = (NOW() AT TIME ZONE b."timezone")::date AND ar."check_out_at" IS NULL) AS "open_check_ins"
          FROM "branches" b WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL ORDER BY b."name" ASC`,
          [gymId, branchId ?? null, w.currentMonthStart, w.endDate, month],
        ),
      );
      return rows.map((r) => ({
        id: String(r['id'] ?? ''), name: String(r['name'] ?? ''),
        grossMinor: String(r['gross'] ?? '0'), refundsMinor: String(r['refunds'] ?? '0'),
        approvedExpensesMinor: String(r['expenses'] ?? '0'), paidPayrollMinor: String(r['payroll'] ?? '0'),
        activeMembers: Number(r['active_members'] ?? 0), newMembers: Number(r['new_members'] ?? 0),
        cancelledSubs: Number(r['cancelled_subs'] ?? 0), openCheckIns: Number(r['open_check_ins'] ?? 0),
        maxCapacity: Number(r['max_capacity'] ?? 0),
      }));
    });
  }

  private async run<T>(fn: (q: (sql: string, params: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_REPORT_MS}`);
      return await fn((sql, params) => runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
