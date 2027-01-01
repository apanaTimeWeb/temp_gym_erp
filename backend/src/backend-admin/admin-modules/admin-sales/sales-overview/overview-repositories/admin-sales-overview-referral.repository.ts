// RESPONSIBILITY: Parameterized read-only TENANT_DB referral attribution queries joining payments, members, and owned referral_sources (Rules 7, 39B, 70, 109).
// FLOW: QueryService -> ReferralRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { SALES_OVERVIEW_LIMITS } from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';

import type {
  RawReferralRevenueRow,
  SalesDateWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-types/admin-sales-overview.types';

/** Read repository owning `referral_sources` catalog reads and referral revenue attribution. */
@Injectable()
export class AdminSalesOverviewReferralRepository {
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

  /** Aggregates settled payment revenue grouped strictly by `(source_code, currency)` (zero mixed-currency sums). */
  async queryReferralRevenueRows(
    gymId: string,
    window: SalesDateWindow,
    branchId?: string,
    currency?: string,
  ): Promise<RawReferralRevenueRow[]> {
    const params: unknown[] = [
      gymId,
      window.timezone,
      window.startDate,
      window.endDate,
      SALES_OVERVIEW_LIMITS.UNATTRIBUTED_LABEL,
      SALES_OVERVIEW_LIMITS.UNATTRIBUTED_CODE,
    ];
    const where = [
      'p."gym_id" = $1::uuid',
      'p."deleted_at" IS NULL',
      `p."status" IN ('PAID', 'COMPLETED', 'SETTLED')`,
      `(COALESCE(p."paid_at", p."created_at") AT TIME ZONE $2)::date BETWEEN $3::date AND $4::date`,
    ];
    if (branchId) { params.push(branchId); where.push(`p."branch_id" = $${params.length}::uuid`); }
    if (currency) { params.push(currency); where.push(`p."currency" = $${params.length}`); }
    const sql = `
      SELECT MAX(COALESCE(NULLIF(BTRIM(rs."label"), ''), NULLIF(BTRIM(m."referral_source"), ''), $5)) AS "source",
             UPPER(COALESCE(NULLIF(BTRIM(rs."code"), ''), NULLIF(BTRIM(m."referral_source"), ''), $6)) AS "source_code",
             p."currency",
             COALESCE(SUM(p."amount_minor"), 0)::bigint::text AS "revenue_minor",
             COUNT(*)::int AS "transaction_count"
      FROM "payments" p
      LEFT JOIN "members" m
        ON m."id" = p."member_id" AND m."gym_id" = p."gym_id" AND m."deleted_at" IS NULL
      LEFT JOIN "referral_sources" rs
        ON rs."gym_id" = p."gym_id" AND rs."deleted_at" IS NULL
       AND UPPER(rs."code") = UPPER(COALESCE(NULLIF(BTRIM(m."referral_source"), ''), ''))
      WHERE ${where.join(' AND ')}
      GROUP BY 2, 3
      ORDER BY SUM(p."amount_minor") DESC, 2 ASC, 3 ASC`;
    return this.withRunner(async (q) => extractReturningRows<RawReferralRevenueRow>(await q(sql, params)));
  }

  /** Lists active referral source catalog entries scoped to caller `gym_id` (covers `IDX_ref_sources_gym_active`). */
  async listActiveReferralSources(gymId: string): Promise<Array<{ id: string; code: string; label: string; sortOrder: number }>> {
    const sql = `
      SELECT "id", "code", "label", "sort_order" AS "sortOrder"
      FROM "referral_sources"
      WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
      ORDER BY "sort_order" ASC, "code" ASC`;
    return this.withRunner(async (q) => extractReturningRows<{ id: string; code: string; label: string; sortOrder: number }>(await q(sql, [gymId])));
  }
}
