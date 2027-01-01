// RESPONSIBILITY: Executes tenant-scoped parameterized PostgreSQL summary queries over TENANT_DB.branches (Rules 0G, 7, 29, 34, 75, 92, 97, 118).
// FLOW: QueryService -> ReadRepository -> TenantDataSourceManagerService -> LATERAL fan-out-free aggregates -> RawBranchSummaryRow[].

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';

import { TenantContextService } from '@/infrastructure/context/tenant-context.service';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { BRANCH_SUMMARY_LATERALS_SQL } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory-sql.constants';
import {
  BRANCH_ALLOWED_SORT_COLUMNS,
  BRANCH_DIRECTORY_LIMITS,
  BranchStatus,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-constants/admin-gyms-branches-directory.constants';
import { AdminGymsBranchesDirectoryNotFoundException } from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-exceptions/admin-gyms-branches-directory.exceptions';

import type {
  BranchListRepositoryFilters,
  RawBranchSummaryRow,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-branches-directory/branches-directory-types/admin-gyms-branches-directory.types';

const SUMMARY_SELECT_COLUMNS = `
  b."id", b."code", b."name", b."gst_number", b."phone", b."email", b."address",
  b."city", b."state", b."opening_time", b."closing_time", b."max_capacity",
  b."timezone", b."currency", b."is_primary", b."is_active",
  rev."gross_revenue_minor", ref."refunds_minor", exp."expenses_minor",
  mem."students_count", stf."staff_count", occ."current_occupancy"
`;

/**
 * GYM_SCOPED read repository for TENANT_DB.branches summary cards (Layer 1 DB routing + Layer 2 gym_id predicate).
 * Zero sibling TypeScript imports — uses verified read-only SQL over same-DB tables (Rule 39A & Rule 92).
 */
@Injectable()
export class AdminGymsBranchesDirectoryReadRepository {
  constructor(
    private readonly tenantDbManager: TenantDataSourceManagerService,
    private readonly tenantContext: TenantContextService,
  ) {}

  /**
   * Lists all non-deleted branches for the authenticated gym with canonical Rule 118 financial aggregates.
   *
   * @param filters - Validated window and optional search/status criteria (never accepts gymId).
   * @returns Typed raw summary rows ordered deterministically by branch name.
   */
  async findAll(filters: BranchListRepositoryFilters): Promise<RawBranchSummaryRow[]> {
    const gymId = this.tenantContext.getGymId();
    const params: unknown[] = [gymId, filters.startDate, filters.endDate];
    const predicates = ['b."gym_id" = $1', 'b."deleted_at" IS NULL'];

    if (filters.status) {
      params.push(filters.status === BranchStatus.ACTIVE);
      predicates.push(`b."is_active" = $${params.length}`);
    }
    if (filters.search) {
      const escapedSearch = filters.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${escapedSearch}%`);
      const idx = params.length;
      predicates.push(
        `(b."name" ILIKE $${idx} ESCAPE '\\' OR b."code" ILIKE $${idx} ESCAPE '\\' OR COALESCE(b."city", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(b."state", '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    const sortColumn = BRANCH_ALLOWED_SORT_COLUMNS.name || BRANCH_DIRECTORY_LIMITS.ROLLING_SORT_COLUMN;
    const sql = `
      SELECT ${SUMMARY_SELECT_COLUMNS}
      FROM "branches" b
      ${BRANCH_SUMMARY_LATERALS_SQL}
      WHERE ${predicates.join(' AND ')}
      ORDER BY ${sortColumn} ASC, b."id" ASC
    `;
    return this.executeWithReportTimeout<RawBranchSummaryRow>(sql, params);
  }

  /**
   * Fetches one non-deleted branch summary scoped to the authenticated gym, or returns null.
   */
  async findById(
    branchId: string,
    startDate: string,
    endDate: string,
  ): Promise<RawBranchSummaryRow | null> {
    const gymId = this.tenantContext.getGymId();
    const sql = `
      SELECT ${SUMMARY_SELECT_COLUMNS}
      FROM "branches" b
      ${BRANCH_SUMMARY_LATERALS_SQL}
      WHERE b."gym_id" = $1 AND b."id" = $4 AND b."deleted_at" IS NULL
      LIMIT 1
    `;
    const rows = await this.executeWithReportTimeout<RawBranchSummaryRow>(sql, [
      gymId,
      startDate,
      endDate,
      branchId,
    ]);
    return rows[0] ?? null;
  }

  /**
   * Fetches one branch summary or throws `AdminGymsBranchesDirectoryNotFoundException` (Rule 56 / Rule 86).
   */
  async findByIdOrThrow(
    branchId: string,
    startDate: string,
    endDate: string,
  ): Promise<RawBranchSummaryRow> {
    const row = await this.findById(branchId, startDate, endDate);
    if (!row) {
      throw new AdminGymsBranchesDirectoryNotFoundException(branchId);
    }
    return row;
  }

  private async executeWithReportTimeout<TRow>(sql: string, params: unknown[]): Promise<TRow[]> {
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
