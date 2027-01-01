// RESPONSIBILITY: Parameterized TENANT_DB read queries for payrolls list, branch/staff ownership checks (Rules 7, 39B, 70).
// FLOW: QueryService/Orchestrator -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero N+1).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  PAYROLL_SORT_COLUMN_MAP,
  PayrollStatusFilter,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';

import type {
  PayrollSortDirection,
  PayrollSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';
import type {
  RawPayrollRow,
  StaffOwnerRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-types/admin-finance-payroll-management.types';

export interface PayrollsQueryInput {
  readonly gymId: string;
  readonly branchId?: string;
  readonly month?: string;
  readonly status?: PayrollStatusFilter;
  readonly search?: string;
  readonly sortKey: PayrollSortKey;
  readonly sortDir: PayrollSortDirection;
  readonly page: number;
  readonly limit: number;
}

const PAYROLL_SELECT = `
  SELECT pr."id", pr."staff_id", pr."branch_id", pr."period_month", pr."total_minor", pr."paid_minor",
         pr."pending_minor", pr."currency", pr."status", pr."paid_at", pr."payment_mode",
         pr."notes", pr."reference_code", s."full_name" AS "staff_name", s."role_code" AS "staff_role"
  FROM "payrolls" pr
  LEFT JOIN "staff" s ON s."id" = pr."staff_id" AND s."gym_id" = pr."gym_id" AND s."deleted_at" IS NULL`;

/** Read repository enforcing gym_id isolation, allowlisted sorts, and escaped ILIKE search. */
@Injectable()
export class AdminFinancePayrollManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (q: (sql: string, p?: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, p) => runner.query(sql, p));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async existsActiveBranch(gymId: string, branchId: string): Promise<boolean> {
    const sql = `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<{ ok: number }>(await q(sql, [gymId, branchId])).length > 0);
  }

  async findActiveStaffOwner(gymId: string, staffId: string): Promise<StaffOwnerRow | null> {
    const sql = `SELECT "id", "primary_branch_id", "full_name", "role_code" FROM "staff" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "status" = 'ACTIVE' AND "deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<StaffOwnerRow>(await q(sql, [gymId, staffId]))[0] ?? null);
  }

  async findById(gymId: string, id: string): Promise<RawPayrollRow | null> {
    const sql = `${PAYROLL_SELECT} WHERE pr."gym_id" = $1::uuid AND pr."id" = $2::uuid AND pr."deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<RawPayrollRow>(await q(sql, [gymId, id]))[0] ?? null);
  }

  /** Lists paginated payroll runs joined read-only with `staff` inside caller `gym_id`. */
  async findPaginated(input: PayrollsQueryInput): Promise<{ rows: RawPayrollRow[]; total: number }> {
    const params: unknown[] = [input.gymId];
    const where: string[] = ['pr."gym_id" = $1::uuid', 'pr."deleted_at" IS NULL'];

    if (input.branchId) { params.push(input.branchId); where.push(`pr."branch_id" = $${params.length}::uuid`); }
    if (input.month) { params.push(input.month); where.push(`pr."period_month" = $${params.length}`); }
    if (input.status && input.status !== PayrollStatusFilter.ALL) {
      params.push(input.status);
      where.push(`pr."status" = $${params.length}::"payrolls_status_enum"`);
    }
    if (input.search) {
      const esc = input.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${esc}%`);
      const i = params.length;
      where.push(`(COALESCE(s."full_name", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(s."role_code", '') ILIKE $${i} ESCAPE '\\' OR pr."staff_id"::text ILIKE $${i} ESCAPE '\\' OR COALESCE(pr."reference_code", '') ILIKE $${i} ESCAPE '\\')`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = PAYROLL_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';

    return this.withRunner(async (q) => {
      const countSql = `SELECT COUNT(*)::int AS "total" FROM "payrolls" pr LEFT JOIN "staff" s ON s."id" = pr."staff_id" AND s."gym_id" = pr."gym_id" AND s."deleted_at" IS NULL WHERE ${whereSql}`;
      const total = Number(extractReturningRows<{ total: number }>(await q(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const lp = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `${PAYROLL_SELECT} WHERE ${whereSql} ORDER BY ${orderCol} ${orderDir} NULLS LAST, pr."id" ASC LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawPayrollRow>(await q(sql, lp)), total };
    });
  }
}
