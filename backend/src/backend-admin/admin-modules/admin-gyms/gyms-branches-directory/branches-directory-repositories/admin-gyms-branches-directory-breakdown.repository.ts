// RESPONSIBILITY: Executes tenant- and branch-scoped breakdown queries for the branch detail drawer (Rules 0G, 7, 29, 34, 92, 97, 118).
// FLOW: QueryService -> BreakdownRepository -> TenantDataSourceManagerService -> payments/expenses/staff/members read SQL.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { BRANCH_DIRECTORY_LIMITS } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';

import type {
  BranchDetailBreakdownFilters,
  RawBranchExpenseItemRow,
  RawBranchRevenueItemRow,
  RawBranchStaffItemRow,
  RawBranchStudentItemRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory.types';

/**
 * Concern-split read repository retrieving detail-drawer line items for one verified branch (Rule 7 & Rule 75).
 * Enforces `gym_id` + `branch_id` + `deleted_at IS NULL` on every query.
 */
@Injectable()
export class AdminGymsBranchesDirectoryBreakdownRepository {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
  ) {}

  /** Loads up to 50 settled payments inside the branch timezone reporting window. */
  async findRevenueItems(
    filters: BranchDetailBreakdownFilters,
  ): Promise<RawBranchRevenueItemRow[]> {
    const gymId = this.tenantContext.getGymId();
    const sql = `
      SELECT
        p."id",
        p."reference_code",
        (p."amount_minor" + p."fee_minor")::bigint::text AS "amount_minor",
        p."currency",
        p."method"::text AS "method",
        to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $3, 'YYYY-MM-DD') AS "tx_date"
      FROM "payments" p
      WHERE p."gym_id" = $1
        AND p."branch_id" = $2
        AND p."deleted_at" IS NULL
        AND p."currency" = $4
        AND p."status" IN (
          'PAID'::public."payments_status_enum",
          'COMPLETED'::public."payments_status_enum",
          'SETTLED'::public."payments_status_enum"
        )
        AND COALESCE(p."paid_at", p."created_at") >= ($5::date)::timestamp AT TIME ZONE $3
        AND COALESCE(p."paid_at", p."created_at") < (($6::date + 1)::timestamp AT TIME ZONE $3)
      ORDER BY COALESCE(p."paid_at", p."created_at") DESC, p."id" ASC
      LIMIT $7
    `;
    return this.executeQuery<RawBranchRevenueItemRow>(sql, [
      gymId,
      filters.branchId,
      filters.timezone,
      filters.currency,
      filters.startDate,
      filters.endDate,
      BRANCH_DIRECTORY_LIMITS.MAX_REVENUE_ITEMS,
    ]);
  }

  /** Loads up to 50 APPROVED expenses inside the reporting window (Rule 118). */
  async findExpenseItems(
    filters: BranchDetailBreakdownFilters,
  ): Promise<RawBranchExpenseItemRow[]> {
    const gymId = this.tenantContext.getGymId();
    const sql = `
      SELECT
        e."id",
        e."title",
        e."category",
        e."amount_minor"::bigint::text AS "amount_minor",
        e."currency",
        to_char(e."expense_date", 'YYYY-MM-DD') AS "expense_date"
      FROM "expenses" e
      WHERE e."gym_id" = $1
        AND e."branch_id" = $2
        AND e."deleted_at" IS NULL
        AND e."currency" = $3
        AND e."status" = 'APPROVED'::public."expenses_status_enum"
        AND e."expense_date" BETWEEN $4::date AND $5::date
      ORDER BY e."expense_date" DESC, e."id" ASC
      LIMIT $6
    `;
    return this.executeQuery<RawBranchExpenseItemRow>(sql, [
      gymId,
      filters.branchId,
      filters.currency,
      filters.startDate,
      filters.endDate,
      BRANCH_DIRECTORY_LIMITS.MAX_EXPENSE_ITEMS,
    ]);
  }

  /** Loads up to 100 active/non-terminated staff assigned to the branch with latest shift window. */
  async findStaffList(branchId: string): Promise<RawBranchStaffItemRow[]> {
    const gymId = this.tenantContext.getGymId();
    const sql = `
      SELECT
        s."id",
        s."full_name",
        s."role_code",
        s."designation",
        s."status"::text AS "status",
        sh."start_time" AS "shift_start",
        sh."end_time" AS "shift_end"
      FROM "branch_staff" bs
      INNER JOIN "staff" s ON s."id" = bs."staff_id" AND s."gym_id" = bs."gym_id"
      LEFT JOIN LATERAL (
        SELECT ts."start_time", ts."end_time"
        FROM "trainer_shifts" ts
        WHERE ts."gym_id" = bs."gym_id"
          AND ts."branch_id" = bs."branch_id"
          AND ts."staff_id" = s."id"
          AND ts."deleted_at" IS NULL
        ORDER BY ts."day_of_week" ASC, ts."start_time" ASC
        LIMIT 1
      ) sh ON true
      WHERE bs."gym_id" = $1
        AND bs."branch_id" = $2
        AND bs."deleted_at" IS NULL
        AND s."deleted_at" IS NULL
        AND s."status" <> 'TERMINATED'::public."staff_status_enum"
      ORDER BY s."full_name" ASC, s."id" ASC
      LIMIT $3
    `;
    return this.executeQuery<RawBranchStaffItemRow>(sql, [
      gymId,
      branchId,
      BRANCH_DIRECTORY_LIMITS.MAX_STAFF_ITEMS,
    ]);
  }

  /** Loads up to 100 non-blacklisted members in the branch joined to their latest plan name. */
  async findStudentList(branchId: string): Promise<RawBranchStudentItemRow[]> {
    const gymId = this.tenantContext.getGymId();
    const sql = `
      SELECT
        m."id",
        m."full_name",
        latest."plan_name",
        m."status"::text AS "status",
        to_char(COALESCE(m."joined_date", m."created_at"::date), 'YYYY-MM-DD') AS "join_date"
      FROM "members" m
      LEFT JOIN LATERAL (
        SELECT mp."name" AS "plan_name"
        FROM "member_subscriptions" ms
        INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = ms."gym_id"
        WHERE ms."gym_id" = m."gym_id"
          AND ms."branch_id" = m."branch_id"
          AND ms."member_id" = m."id"
          AND ms."deleted_at" IS NULL
          AND mp."deleted_at" IS NULL
        ORDER BY ms."end_date" DESC, ms."created_at" DESC
        LIMIT 1
      ) latest ON true
      WHERE m."gym_id" = $1
        AND m."branch_id" = $2
        AND m."deleted_at" IS NULL
        AND m."status" <> 'BLACKLISTED'::public."members_status_enum"
      ORDER BY m."full_name" ASC, m."id" ASC
      LIMIT $3
    `;
    return this.executeQuery<RawBranchStudentItemRow>(sql, [
      gymId,
      branchId,
      BRANCH_DIRECTORY_LIMITS.MAX_STUDENT_ITEMS,
    ]);
  }

  private async executeQuery<TRow>(sql: string, params: unknown[]): Promise<TRow[]> {
    const dataSource = await this.tenantDbManager.getCurrentTenantDataSource();
    const queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.query(`SET LOCAL statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_REPORT_MS}`);
      const rows: unknown = await queryRunner.query(sql, params);
      await queryRunner.commitTransaction();
      return Array.isArray(rows) ? (rows as TRow[]) : [];
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
