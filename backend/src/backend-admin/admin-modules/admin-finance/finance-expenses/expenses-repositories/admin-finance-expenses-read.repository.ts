// RESPONSIBILITY: Parameterized TENANT_DB read queries for expenses list, branch check, and BIGINT per-currency totals (Rules 7, 39B, 70, 109, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset; zero N+1).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  EXPENSE_SORT_COLUMN_MAP,
  ExpenseCategoryFilter,
  ExpenseStatusFilter,
  type ExpenseSortDirection,
  type ExpenseSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-constants/admin-finance-expenses.constants';

import type {
  ExpenseCurrencyTotalRow,
  RawExpenseRow,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-types/admin-finance-expenses.types';

export interface ExpensesQueryInput {
  readonly gymId: string;
  readonly branchId?: string;
  readonly category?: ExpenseCategoryFilter;
  readonly status?: ExpenseStatusFilter;
  readonly search?: string;
  readonly sortKey: ExpenseSortKey;
  readonly sortDir: ExpenseSortDirection;
  readonly page: number;
  readonly limit: number;
}

/** Read repository enforcing gym_id isolation, allowlisted sorts, escaped ILIKE search, and exact BIGINT currency sums. */
@Injectable()
export class AdminFinanceExpensesReadRepository {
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

  /** Lists paginated expenses joined read-only with branches plus per-currency BIGINT totals. */
  async findPaginated(input: ExpensesQueryInput): Promise<{
    rows: RawExpenseRow[];
    total: number;
    currencyTotals: ExpenseCurrencyTotalRow[];
  }> {
    const params: unknown[] = [input.gymId];
    const where: string[] = ['e."gym_id" = $1::uuid', 'e."deleted_at" IS NULL'];

    if (input.branchId) { params.push(input.branchId); where.push(`e."branch_id" = $${params.length}::uuid`); }
    if (input.category && input.category !== ExpenseCategoryFilter.ALL) {
      params.push(input.category);
      where.push(`UPPER(e."category") = $${params.length}`);
    }
    if (input.status && input.status !== ExpenseStatusFilter.ALL) {
      params.push(input.status);
      where.push(`e."status" = $${params.length}::"expenses_status_enum"`);
    }
    if (input.search) {
      const esc = input.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${esc}%`);
      const i = params.length;
      where.push(`(COALESCE(e."title", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(e."notes", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(e."vendor", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(e."bill_number", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(e."category", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(b."name", '') ILIKE $${i} ESCAPE '\\')`);
    }

    const whereSql = where.join(' AND ');
    const branchJoin = `LEFT JOIN "branches" b ON b."id" = e."branch_id" AND b."gym_id" = e."gym_id" AND b."deleted_at" IS NULL`;
    const orderCol = EXPENSE_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';

    return this.withRunner(async (q) => {
      const countSql = `SELECT COUNT(*)::int AS "total" FROM "expenses" e ${branchJoin} WHERE ${whereSql}`;
      const total = Number(extractReturningRows<{ total: number }>(await q(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0, currencyTotals: [] };

      const totalsSql = `
        SELECT e."currency",
               COALESCE(SUM(e."amount_minor"), 0)::bigint::text AS "total_minor",
               COALESCE(SUM(CASE WHEN e."status" = 'APPROVED' THEN e."amount_minor" ELSE 0 END), 0)::bigint::text AS "approved_minor"
        FROM "expenses" e ${branchJoin}
        WHERE ${whereSql}
        GROUP BY e."currency"`;
      const currencyTotals = extractReturningRows<ExpenseCurrencyTotalRow>(await q(totalsSql, params));

      const lp = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `
        SELECT e."id", e."branch_id", b."name" AS "branch_name", e."category", e."title",
               e."amount_minor", e."tax_amount_minor", e."currency", e."expense_date", e."status",
               e."approved_by_user_id", e."recorded_by_user_id", e."recorded_by_name",
               e."payment_mode", e."vendor", e."bill_number", e."receipt_url", e."notes"
        FROM "expenses" e ${branchJoin}
        WHERE ${whereSql}
        ORDER BY ${orderCol} ${orderDir} NULLS LAST, e."id" ASC
        LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawExpenseRow>(await q(sql, lp)), total, currencyTotals };
    });
  }
}
