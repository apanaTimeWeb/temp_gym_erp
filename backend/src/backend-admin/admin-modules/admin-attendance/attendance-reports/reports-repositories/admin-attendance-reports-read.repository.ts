// RESPONSIBILITY: Parameterized read-only TENANT_DB queries aggregating attendance_records and branches (Rules 7, 39B, 70, 71).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero writes).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type {
  BranchAttendanceTotalRow,
  BranchWeekdayAttendanceRow,
  ReportBranchRow,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-types/admin-attendance-reports.types';

/** Read-only aggregate repository strictly scoped to verified JWT `gym_id` and non-deleted member check-ins. */
@Injectable()
export class AdminAttendanceReportsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async listActiveBranches(gymId: string, branchId: string | null): Promise<ReportBranchRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const params: unknown[] = [gymId];
      let filterSql = '';
      if (branchId) {
        params.push(branchId);
        filterSql = ` AND "id" = $2::uuid`;
      }
      const sql = `
        SELECT "id", "name"
        FROM "branches"
        WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL${filterSql}
        ORDER BY "name" ASC, "id" ASC
      `;
      return extractReturningRows<ReportBranchRow>(await runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchBranchTotals(
    gymId: string,
    branchId: string | null,
    from: string,
    to: string,
  ): Promise<BranchAttendanceTotalRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const params: unknown[] = [gymId, from, to];
      let branchSql = '';
      if (branchId) {
        params.push(branchId);
        branchSql = ` AND "branch_id" = $4::uuid`;
      }
      const sql = `
        SELECT
          "branch_id",
          COUNT(*) FILTER (WHERE "status" IN ('PRESENT', 'LATE'))::int AS "total_check_ins",
          COUNT(*)::int AS "total_records"
        FROM "attendance_records"
        WHERE "gym_id" = $1::uuid
          AND "subject_type" = 'MEMBER'::"attend_subject_type_enum"
          AND "deleted_at" IS NULL
          AND "attendance_date" >= $2::date
          AND "attendance_date" <= $3::date${branchSql}
        GROUP BY "branch_id"
      `;
      return extractReturningRows<BranchAttendanceTotalRow>(await runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchBranchWeekdayCounts(
    gymId: string,
    branchId: string | null,
    from: string,
    to: string,
  ): Promise<BranchWeekdayAttendanceRow[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const params: unknown[] = [gymId, from, to];
      let branchSql = '';
      if (branchId) {
        params.push(branchId);
        branchSql = ` AND "branch_id" = $4::uuid`;
      }
      const sql = `
        SELECT
          "branch_id",
          EXTRACT(ISODOW FROM "attendance_date")::int AS "iso_dow",
          COUNT(*) FILTER (WHERE "status" IN ('PRESENT', 'LATE'))::int AS "check_ins",
          COUNT(*)::int AS "total_records"
        FROM "attendance_records"
        WHERE "gym_id" = $1::uuid
          AND "subject_type" = 'MEMBER'::"attend_subject_type_enum"
          AND "deleted_at" IS NULL
          AND "attendance_date" >= $2::date
          AND "attendance_date" <= $3::date${branchSql}
        GROUP BY "branch_id", EXTRACT(ISODOW FROM "attendance_date")::int
      `;
      return extractReturningRows<BranchWeekdayAttendanceRow>(await runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
