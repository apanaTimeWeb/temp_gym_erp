// RESPONSIBILITY: Parameterized TENANT_DB read queries for payments list, member payments, and ownership checks (Rules 7, 35, 39B, 70, 118, 119).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (LATERAL plan/refund joins; statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  PAYMENT_SORT_COLUMN_MAP,
  PaymentMethodFilter,
  PaymentStatusFilter,
  type PaymentSortDirection,
  type PaymentSortKey,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants';

import type { RawPaymentRow } from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-types/admin-finance-payments.types';

export interface PaymentsQueryInput {
  readonly gymId: string;
  readonly branchId?: string;
  readonly memberId?: string;
  readonly search?: string;
  readonly method?: PaymentMethodFilter;
  readonly status?: PaymentStatusFilter;
  readonly sortKey: PaymentSortKey;
  readonly sortDir: PaymentSortDirection;
  readonly page: number;
  readonly limit: number;
}

const PAYMENT_JOINS = `
  LEFT JOIN "members" m ON m."id" = p."member_id" AND m."gym_id" = p."gym_id" AND m."deleted_at" IS NULL
  LEFT JOIN LATERAL (
    SELECT mp."name" AS "plan_name" FROM "member_subscriptions" ms
    INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = p."gym_id"
    WHERE ms."gym_id" = p."gym_id" AND ms."member_id" = p."member_id" AND ms."deleted_at" IS NULL
    ORDER BY (ms."status" = 'ACTIVE') DESC, ms."end_date" DESC LIMIT 1
  ) sub ON p."member_id" IS NOT NULL
  LEFT JOIN LATERAL (
    SELECT pr."reason" AS "refund_reason", pr."reversal_journal_id"
    FROM "payment_refunds" pr
    WHERE pr."gym_id" = p."gym_id" AND pr."payment_id" = p."id" AND pr."deleted_at" IS NULL
    ORDER BY pr."created_at" DESC LIMIT 1
  ) ref ON true`;

/** Read repository enforcing gym_id isolation, allowlisted sorts, and escaped ILIKE search. */
@Injectable()
export class AdminFinancePaymentsReadRepository {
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

  async existsActiveMember(gymId: string, memberId: string): Promise<boolean> {
    const sql = `SELECT 1 AS "ok" FROM "members" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<{ ok: number }>(await q(sql, [gymId, memberId])).length > 0);
  }

  /** Lists paginated payments with real LATERAL plan and refund/reversal journal traceability. */
  async findPaginated(input: PaymentsQueryInput): Promise<{ rows: RawPaymentRow[]; total: number }> {
    const params: unknown[] = [input.gymId];
    const where: string[] = ['p."gym_id" = $1::uuid', 'p."deleted_at" IS NULL'];

    if (input.branchId) { params.push(input.branchId); where.push(`p."branch_id" = $${params.length}::uuid`); }
    if (input.memberId) { params.push(input.memberId); where.push(`p."member_id" = $${params.length}::uuid`); }
    if (input.method && input.method !== PaymentMethodFilter.ALL) {
      params.push(input.method);
      where.push(`p."method" = $${params.length}::"payments_method_enum"`);
    }
    if (input.status && input.status !== PaymentStatusFilter.ALL) {
      if (input.status === PaymentStatusFilter.DUE) {
        where.push(`p."status" IN ('PENDING', 'PARTIAL')`);
      } else {
        params.push(input.status);
        where.push(`p."status" = $${params.length}::"payments_status_enum"`);
      }
    }
    if (input.search) {
      const esc = input.search.replace(/[\\%_]/g, '\\$&');
      params.push(`%${esc}%`);
      const i = params.length;
      where.push(`(COALESCE(p."invoice_number", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(p."reference_code", '') ILIKE $${i} ESCAPE '\\' OR COALESCE(m."full_name", '') ILIKE $${i} ESCAPE '\\')`);
    }

    const whereSql = where.join(' AND ');
    const orderCol = PAYMENT_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'asc' ? 'ASC' : 'DESC';

    return this.withRunner(async (q) => {
      const countSql = `SELECT COUNT(*)::int AS "total" FROM "payments" p LEFT JOIN "members" m ON m."id" = p."member_id" AND m."gym_id" = p."gym_id" AND m."deleted_at" IS NULL WHERE ${whereSql}`;
      const total = Number(extractReturningRows<{ total: number }>(await q(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const lp = [...params, input.limit, (input.page - 1) * input.limit];
      const sql = `
        SELECT p."id", p."branch_id", p."member_id", p."amount_minor", p."fee_minor",
               p."gst_amount_minor", p."tax_rate_bps", p."discount_minor", p."currency",
               p."method", p."status", p."reference_code", p."invoice_number", p."receipt_number",
               p."coupon_code", p."hsn_code", p."notes", p."paid_at", p."created_at",
               m."full_name" AS "member_name", m."email" AS "member_email", m."phone" AS "member_phone",
               sub."plan_name", ref."refund_reason", ref."reversal_journal_id"
        FROM "payments" p ${PAYMENT_JOINS}
        WHERE ${whereSql}
        ORDER BY ${orderCol} ${orderDir} NULLS LAST, p."id" ASC
        LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawPaymentRow>(await q(sql, lp)), total };
    });
  }
}
