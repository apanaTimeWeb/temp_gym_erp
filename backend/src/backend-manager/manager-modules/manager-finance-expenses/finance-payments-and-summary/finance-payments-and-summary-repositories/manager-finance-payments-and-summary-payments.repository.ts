// RESPONSIBILITY: Parameterized TENANT_DB read queries for payments list, member history, and CSV export (Rules 7, 21, 71, 109).
// FLOW: QueryService -> PaymentsRepository -> TENANT_DB.payments LEFT JOIN members/membership_plans (zero N+1).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { MANAGER_FINANCE_LIMITS } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';
import {
  escapeLikePattern,
  mapFeMethodToDbList,
  mapFeStatusToDbList,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-domain/manager-finance-payments-and-summary.domain';

import type {
  FinancePaymentsFilterInput,
  RawFinancePaymentRow,
} from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-types/manager-finance-payments-and-summary.types';

const SELECT_PAYMENT_COLS = `
  p."id", p."member_id", p."amount_minor", p."gst_amount_minor", p."discount_minor",
  p."method", p."status", p."invoice_number", p."receipt_number", p."coupon_code",
  p."notes", p."paid_at", p."created_at",
  m."full_name" AS "member_name", m."email" AS "member_email", m."phone" AS "member_phone",
  mp."name" AS "plan_name"`;

const PAYMENT_JOINS = `
  LEFT JOIN "members" m ON m."id" = p."member_id" AND m."gym_id" = p."gym_id" AND m."deleted_at" IS NULL
  LEFT JOIN "membership_plans" mp ON mp."id" = p."plan_id" AND mp."gym_id" = p."gym_id" AND mp."deleted_at" IS NULL`;

/** Concern-split repository serving scoped payment reads and bounded CSV export queries. */
@Injectable()
export class ManagerFinancePaymentsAndSummaryPaymentsRepository {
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

  /** Returns filtered, paginated payment rows plus exact total count. */
  async findPaginated(
    input: FinancePaymentsFilterInput,
  ): Promise<{ rows: RawFinancePaymentRow[]; total: number }> {
    const built = this.buildWhereClause(input);
    if (!built) return { rows: [], total: 0 };

    return this.withRunner(async (query) => {
      const countRaw = await query(
        `SELECT COUNT(*)::int AS "total" FROM "payments" p ${PAYMENT_JOINS} WHERE ${built.whereSql}`,
        built.params,
      );
      const total = Number(extractReturningRows<{ total: number }>(countRaw)[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const offset = (input.page - 1) * input.limit;
      const listParams = [...built.params, input.limit, offset];
      const rowsRaw = await query(
        `SELECT ${SELECT_PAYMENT_COLS}
         FROM "payments" p ${PAYMENT_JOINS}
         WHERE ${built.whereSql}
         ORDER BY COALESCE(p."paid_at", p."created_at") DESC, p."id" ASC
         LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
        listParams,
      );
      return { rows: extractReturningRows<RawFinancePaymentRow>(rowsRaw), total };
    });
  }

  /** Returns payment history for a single member strictly inside caller gym+branch scope. */
  async findByMemberId(
    gymId: string,
    branchId: string,
    memberId: string,
  ): Promise<RawFinancePaymentRow[]> {
    const rowsRaw = await this.withRunner((query) =>
      query(
        `SELECT ${SELECT_PAYMENT_COLS}
         FROM "payments" p ${PAYMENT_JOINS}
         WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid
           AND p."member_id" = $3::uuid AND p."deleted_at" IS NULL
         ORDER BY COALESCE(p."paid_at", p."created_at") DESC, p."id" ASC
         LIMIT ${MANAGER_FINANCE_LIMITS.EXPORT_MAX_ROWS}`,
        [gymId, branchId, memberId],
      ),
    );
    return extractReturningRows<RawFinancePaymentRow>(rowsRaw);
  }

  /** Returns up to 1000 recent branch payments for safe server-generated CSV export. */
  async findForCsvExport(gymId: string, branchId: string): Promise<RawFinancePaymentRow[]> {
    const rowsRaw = await this.withRunner((query) =>
      query(
        `SELECT ${SELECT_PAYMENT_COLS}
         FROM "payments" p ${PAYMENT_JOINS}
         WHERE p."gym_id" = $1::uuid AND p."branch_id" = $2::uuid AND p."deleted_at" IS NULL
         ORDER BY COALESCE(p."paid_at", p."created_at") DESC, p."id" ASC
         LIMIT ${MANAGER_FINANCE_LIMITS.EXPORT_MAX_ROWS}`,
        [gymId, branchId],
      ),
    );
    return extractReturningRows<RawFinancePaymentRow>(rowsRaw);
  }

  private buildWhereClause(
    input: FinancePaymentsFilterInput,
  ): { whereSql: string; params: unknown[] } | null {
    const params: unknown[] = [input.gymId, input.branchId];
    const where: string[] = ['p."gym_id" = $1::uuid', 'p."branch_id" = $2::uuid', 'p."deleted_at" IS NULL'];

    if (input.status) {
      const dbStatuses = mapFeStatusToDbList(input.status);
      if (dbStatuses.length === 0) return null;
      params.push(dbStatuses);
      where.push(`p."status"::text = ANY($${params.length}::text[])`);
    }
    if (input.method) {
      const dbMethods = mapFeMethodToDbList(input.method);
      if (dbMethods.length === 0) return null;
      params.push(dbMethods);
      where.push(`p."method"::text = ANY($${params.length}::text[])`);
    }
    if (input.dateFrom) {
      params.push(input.timezone, input.dateFrom);
      where.push(`to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $${params.length - 1}, 'YYYY-MM-DD') >= $${params.length}`);
    }
    if (input.dateTo) {
      params.push(input.timezone, input.dateTo);
      where.push(`to_char(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $${params.length - 1}, 'YYYY-MM-DD') <= $${params.length}`);
    }
    if (input.search) {
      params.push(`%${escapeLikePattern(input.search)}%`);
      const i = params.length;
      where.push(
        `(COALESCE(p."invoice_number", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(m."full_name", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(p."method"::text, '') ILIKE $${i} ESCAPE '\\' OR COALESCE(mp."name", '') ILIKE $${i} ESCAPE '\\')`,
      );
    }
    return { whereSql: where.join(' AND '), params };
  }
}
