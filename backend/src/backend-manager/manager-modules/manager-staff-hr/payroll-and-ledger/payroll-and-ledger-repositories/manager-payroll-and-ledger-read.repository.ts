// RESPONSIBILITY: Read-only parameterized SQL queries for payrolls, HR summary, and staff ledger (Rules 7, 21, 71, 109, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (payrolls, staff, staff_dues, ledger_entries, tenant_settings).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { PAYROLL_LEDGER_LIMITS } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';
import {
  escapeLikePattern,
  toNonNegInt,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-domain/manager-payroll-and-ledger.domain';

import type {
  HrSummaryWire,
  LedgerRawRow,
  PayrollRawRow,
} from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-types/manager-payroll-and-ledger.types';
import type { EntityManager, QueryRunner } from 'typeorm';

/** Concern-split read repository enforcing gym_id + branch_id + soft-delete predicates. */
@Injectable()
export class ManagerPayrollAndLedgerReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (runner: QueryRunner) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work(runner);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant IANA business_timezone (fallback Asia/Kolkata). */
  async findBusinessTimezone(gymId: string): Promise<string> {
    return this.withRunner(async (runner) => {
      const raw: unknown = await runner.query(
        `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL LIMIT 1`,
        [gymId],
      );
      const tz = extractReturningRows<{ business_timezone?: string }>(raw)[0]?.business_timezone;
      return tz && isValidIanaTimezone(tz) ? tz : PAYROLL_LEDGER_LIMITS.DEFAULT_TIMEZONE;
    });
  }

  /** Fetches paginated branch payrolls joined with staff name & role (short-circuits when total === 0). */
  async findPayrolls(
    gymId: string,
    branchId: string,
    filters: { search?: string; month?: string; status?: string; staffId?: string; page: number; limit: number },
  ): Promise<{ rows: PayrollRawRow[]; total: number }> {
    const params: unknown[] = [gymId, branchId];
    let clauses = '';
    if (filters.month) { params.push(filters.month); clauses += ` AND p."period_month" = $${params.length}`; }
    if (filters.status && filters.status !== 'ALL') { params.push(filters.status); clauses += ` AND p."status"::text = $${params.length}`; }
    if (filters.staffId) { params.push(filters.staffId); clauses += ` AND p."staff_id" = $${params.length}::uuid`; }
    if (filters.search?.trim()) {
      params.push(`%${escapeLikePattern(filters.search.trim())}%`);
      const i = params.length;
      clauses += ` AND (s."full_name" ILIKE $${i} ESCAPE '\\' OR s."role_code" ILIKE $${i} ESCAPE '\\' OR p."id"::text ILIKE $${i} ESCAPE '\\')`;
    }
    const baseFrom = `
      FROM "payrolls" p
      LEFT JOIN "staff" s ON s."id" = p."staff_id" AND s."gym_id" = $1::uuid AND s."deleted_at" IS NULL
      WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL${clauses}`;
    return this.withRunner(async (runner) => {
      const countRaw: unknown = await runner.query(`SELECT COUNT(*)::int AS "total" ${baseFrom}`, params);
      const total = toNonNegInt(extractReturningRows<{ total: number }>(countRaw)[0]?.total);
      if (total === 0) return { rows: [], total: 0 };
      const pageParams = [...params, filters.limit, (filters.page - 1) * filters.limit];
      const rowsRaw: unknown = await runner.query(
        `SELECT p."id", p."staff_id", p."period_month", p."total_minor", p."paid_minor", p."pending_minor",
                p."currency", p."status", p."paid_at", p."payment_mode", p."notes",
                s."full_name" AS "staff_name", s."role_code" AS "staff_role"
         ${baseFrom}
         ORDER BY p."period_month" DESC, p."created_at" DESC, p."id" DESC
         LIMIT $${pageParams.length - 1} OFFSET $${pageParams.length}`,
        pageParams,
      );
      return { rows: extractReturningRows<PayrollRawRow>(rowsRaw), total };
    });
  }

  /** Fetches a single active payroll row inside caller branch (optional TX EntityManager). */
  async findPayrollById(gymId: string, branchId: string, id: string, manager?: EntityManager): Promise<PayrollRawRow | null> {
    const sql = `SELECT p."id", p."staff_id", p."period_month", p."total_minor", p."paid_minor", p."pending_minor",
              p."currency", p."status", p."paid_at", p."payment_mode", p."notes",
              s."full_name" AS "staff_name", s."role_code" AS "staff_role"
       FROM "payrolls" p
       LEFT JOIN "staff" s ON s."id" = p."staff_id" AND s."gym_id" = $1::uuid AND s."deleted_at" IS NULL
       WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."id" = $3::uuid AND p."deleted_at" IS NULL
       LIMIT 1`;
    const raw: unknown = manager
      ? await manager.query(sql, [gymId, branchId, id])
      : await this.withRunner((runner) => runner.query(sql, [gymId, branchId, id]));
    return extractReturningRows<PayrollRawRow>(raw)[0] ?? null;
  }

  /** Computes single-branch HR & payroll summary KPIs anchored to tenant TZ month sequentially on one runner. */
  async getHrSummary(gymId: string, branchId: string, periodMonth: string): Promise<HrSummaryWire> {
    return this.withRunner(async (runner) => {
      const staffRaw: unknown = await runner.query(
        `SELECT COUNT(*)::int AS "total_staff",
                COUNT(*) FILTER (WHERE "status" = 'ACTIVE')::int AS "active_staff"
         FROM "staff" WHERE "gym_id" = $1::uuid AND "primary_branch_id" = $2::uuid AND "deleted_at" IS NULL`,
        [gymId, branchId],
      );
      const payRaw: unknown = await runner.query(
        `SELECT COALESCE(SUM("total_minor"::bigint), 0)::bigint AS "total_salary",
                COALESCE(SUM("paid_minor"::bigint), 0)::bigint AS "total_paid",
                COALESCE(SUM("pending_minor"::bigint), 0)::bigint AS "total_due",
                COUNT(*)::int AS "total_payrolls",
                COUNT(*) FILTER (WHERE "pending_minor" > 0)::int AS "pending_count",
                COUNT(*) FILTER (WHERE "pending_minor" = 0 AND "paid_minor" > 0)::int AS "paid_count"
         FROM "payrolls"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "period_month" = $3 AND "deleted_at" IS NULL`,
        [gymId, branchId, periodMonth],
      );
      const advRaw: unknown = await runner.query(
        `SELECT COALESCE(SUM("amount_minor"::bigint), 0)::bigint AS "total_advance"
         FROM "ledger_entries"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "entry_type" = 'ADVANCE_GIVEN' AND "direction" = 'DEBIT'`,
        [gymId, branchId],
      );
      const st = extractReturningRows<{ total_staff: number; active_staff: number }>(staffRaw)[0];
      const py = extractReturningRows<{ total_salary: string | number; total_paid: string | number; total_due: string | number; total_payrolls: number; pending_count: number; paid_count: number }>(payRaw)[0];
      const ad = extractReturningRows<{ total_advance: string | number }>(advRaw)[0];
      return {
        totalSalaryThisMonth: toNonNegInt(py?.total_salary), totalSalaryPaid: toNonNegInt(py?.total_paid),
        totalSalaryDue: toNonNegInt(py?.total_due), totalAdvanceGiven: toNonNegInt(ad?.total_advance),
        pendingPaymentsCount: toNonNegInt(py?.pending_count), totalStaff: toNonNegInt(st?.total_staff),
        activeStaff: toNonNegInt(st?.active_staff), totalPayrollThisMonth: toNonNegInt(py?.total_payrolls),
        paidCount: toNonNegInt(py?.paid_count),
      };
    });
  }

  /** Confirms staff belongs to caller branch and returns chronological immutable ledger_entries rows. */
  async findLedgerByStaff(gymId: string, branchId: string, staffId: string): Promise<{ exists: boolean; rows: LedgerRawRow[] }> {
    return this.withRunner(async (runner) => {
      const okRaw: unknown = await runner.query(
        `SELECT "id" FROM "staff" WHERE "gym_id" = $1::uuid AND "primary_branch_id" = $2::uuid AND "id" = $3::uuid AND "deleted_at" IS NULL LIMIT 1`,
        [gymId, branchId, staffId],
      );
      if (extractReturningRows<{ id: string }>(okRaw).length === 0) return { exists: false, rows: [] };
      const rowsRaw: unknown = await runner.query(
        `SELECT "id", "staff_id", "created_at", "entry_type", "direction", "amount_minor", "reference_id", "payment_method", "narration"
         FROM "ledger_entries"
         WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "staff_id" = $3::uuid
         ORDER BY "created_at" ASC, "id" ASC
         LIMIT $4::int`,
        [gymId, branchId, staffId, PAYROLL_LEDGER_LIMITS.MAX_LEDGER_ROWS],
      );
      return { exists: true, rows: extractReturningRows<LedgerRawRow>(rowsRaw) };
    });
  }
}
