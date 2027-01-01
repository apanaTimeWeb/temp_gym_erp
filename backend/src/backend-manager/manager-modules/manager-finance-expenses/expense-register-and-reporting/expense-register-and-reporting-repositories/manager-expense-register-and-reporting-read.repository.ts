// RESPONSIBILITY: Parameterized TENANT_DB read queries for expenses list, detail, stats, and business_timezone (Rules 7, 21, 71, 109, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB.expenses / tenant_settings (zero N+1, strict gym_id + branch_id scoping).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { MANAGER_EXPENSE_SORT_COLUMNS } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';
import {
  escapeLikePattern,
  mapWireStatusToDb,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-domain/manager-expense-register-and-reporting.domain';

import type {
  ExpenseListFilterCriteria,
  RawManagerExpenseRow,
  RawManagerExpenseStatsRow,
} from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-types/manager-expense-register-and-reporting.types';

const SELECT_EXPENSE_COLS = `
  e."id", e."title", e."category", e."amount_minor", e."tax_amount_minor",
  e."currency", e."expense_date", e."status", e."bill_number", e."notes",
  e."receipt_url", e."vendor", e."payment_mode", e."approved_by_user_id",
  e."created_at", e."updated_at"`;

/** Read-only repository enforcing gym_id + branch_id isolation and allowlisted dynamic sorts. */
@Injectable()
export class ManagerExpenseRegisterAndReportingReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(
    work: (query: (sql: string, params?: unknown[]) => Promise<unknown>) => Promise<T>,
  ): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work((sql, params) => runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback (Rule 71). */
  async findBusinessTimezone(gymId: string): Promise<string> {
    const rows = await this.withRunner((query) =>
      query(
        `SELECT ts."business_timezone" FROM "tenant_settings" ts
         WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL
         ORDER BY ts."updated_at" DESC
         LIMIT 1`,
        [gymId],
      ),
    );
    const tz = extractReturningRows<{ business_timezone?: string }>(rows)[0]?.business_timezone;
    return tz && isValidIanaTimezone(tz) ? tz : 'Asia/Kolkata';
  }

  /** Fetches paginated non-rejected expense rows matching filters and total count. */
  async findPaginated(input: ExpenseListFilterCriteria): Promise<{ rows: RawManagerExpenseRow[]; total: number }> {
    const { whereSql, params } = this.buildWhereClause(input);
    const orderCol = MANAGER_EXPENSE_SORT_COLUMNS[input.sortBy] ?? 'e."expense_date"';
    const orderDir = input.sortOrder === 'asc' ? 'ASC' : 'DESC';

    return this.withRunner(async (query) => {
      const countRaw = await query(
        `SELECT COUNT(*)::int AS "total" FROM "expenses" e WHERE ${whereSql}`,
        params,
      );
      const total = Number(extractReturningRows<{ total: number }>(countRaw)[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const offset = (input.page - 1) * input.limit;
      const listParams = [...params, input.limit, offset];
      const rowsRaw = await query(
        `SELECT ${SELECT_EXPENSE_COLS}
         FROM "expenses" e
         WHERE ${whereSql}
         ORDER BY ${orderCol} ${orderDir} NULLS LAST, e."id" ASC
         LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
        listParams,
      );
      return { rows: extractReturningRows<RawManagerExpenseRow>(rowsRaw), total };
    });
  }

  /** Fetches one active expense record strictly within caller gym_id + branch_id scope. */
  async findById(gymId: string, branchId: string, id: string): Promise<RawManagerExpenseRow | null> {
    const rowsRaw = await this.withRunner((query) =>
      query(
        `SELECT ${SELECT_EXPENSE_COLS}
         FROM "expenses" e
         WHERE e."id" = $1::uuid AND e."gym_id" = $2::uuid AND e."branch_id" = $3::uuid
           AND e."status" IN ('DRAFT', 'PENDING', 'APPROVED') AND e."deleted_at" IS NULL
         LIMIT 1`,
        [id, gymId, branchId],
      ),
    );
    return extractReturningRows<RawManagerExpenseRow>(rowsRaw)[0] ?? null;
  }

  /** Aggregates minor-unit totals using Rule 118 (`APPROVED` strictly for paid) and tenant-TZ current month. */
  async computeStats(
    input: Omit<ExpenseListFilterCriteria, 'page' | 'limit' | 'sortBy' | 'sortOrder'>,
    monthFrom: string,
    monthTo: string,
  ): Promise<RawManagerExpenseStatsRow | undefined> {
    const { whereSql, params } = this.buildWhereClause(input);
    const mFromIdx = params.length + 1;
    const mToIdx = params.length + 2;
    const statsRaw = await this.withRunner((query) =>
      query(
        `SELECT
           COALESCE(SUM(e."amount_minor"), 0)::bigint::text AS "total_amount_minor",
           COALESCE(SUM(CASE WHEN e."status" = 'APPROVED' THEN e."amount_minor" ELSE 0 END), 0)::bigint::text AS "paid_amount_minor",
           COALESCE(SUM(CASE WHEN e."status" IN ('PENDING', 'DRAFT') THEN e."amount_minor" ELSE 0 END), 0)::bigint::text AS "pending_amount_minor",
           COALESCE(SUM(CASE WHEN e."expense_date" BETWEEN $${mFromIdx}::date AND $${mToIdx}::date THEN e."amount_minor" ELSE 0 END), 0)::bigint::text AS "this_month_amount_minor"
         FROM "expenses" e
         WHERE ${whereSql}`,
        [...params, monthFrom, monthTo],
      ),
    );
    return extractReturningRows<RawManagerExpenseStatsRow>(statsRaw)[0];
  }

  private buildWhereClause(
    input: Omit<ExpenseListFilterCriteria, 'page' | 'limit' | 'sortBy' | 'sortOrder'>,
  ): { whereSql: string; params: unknown[] } {
    const params: unknown[] = [input.gymId, input.branchId];
    const where: string[] = ['e."gym_id" = $1::uuid', 'e."branch_id" = $2::uuid', 'e."deleted_at" IS NULL'];

    if (input.status === 'PAID') {
      params.push(mapWireStatusToDb('PAID'));
      where.push(`e."status" = $${params.length}::"expenses_status_enum"`);
    } else if (input.status === 'PENDING') {
      where.push(`e."status" IN ('PENDING', 'DRAFT')`);
    } else {
      where.push(`e."status" IN ('DRAFT', 'PENDING', 'APPROVED')`);
    }
    if (input.category) {
      params.push(input.category.toUpperCase());
      where.push(`UPPER(e."category") = $${params.length}`);
    }
    if (input.dateFrom) {
      params.push(input.dateFrom);
      where.push(`e."expense_date" >= $${params.length}::date`);
    }
    if (input.dateTo) {
      params.push(input.dateTo);
      where.push(`e."expense_date" <= $${params.length}::date`);
    }
    if (input.search) {
      params.push(`%${escapeLikePattern(input.search)}%`);
      const i = params.length;
      where.push(
        `(e."title" ILIKE $${i} ESCAPE '\\' OR e."category" ILIKE $${i} ESCAPE '\\' OR COALESCE(e."vendor", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(e."bill_number", '') ILIKE $${i} ESCAPE '\\')`,
      );
    }
    return { whereSql: where.join(' AND '), params };
  }
}
