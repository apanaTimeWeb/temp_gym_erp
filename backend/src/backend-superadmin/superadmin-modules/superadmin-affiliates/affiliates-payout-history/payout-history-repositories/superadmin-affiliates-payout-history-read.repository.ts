// RESPONSIBILITY: Parameterized read-only SQL queries for MASTER_DB.platform_affiliate_payouts with authorized same-DB read join to platform_affiliates (Rules 0A.2, 7, 39A, 94, 122).
// FLOW: QueryService -> ReadRepository -> scoped parameterized PostgreSQL queries -> RawAffiliatePayoutRow[].

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { PAYOUT_SORT_COLUMNS } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-constants/superadmin-affiliates-payout-history.constants';

import type {
  PayoutHistoryListFilter,
  RawAffiliatePayoutRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-types/superadmin-affiliates-payout-history.types';

/** Escapes SQL LIKE wildcards so literal %, _, and \ match safely. */
function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Read repository owning filtered, stably sorted payout ledger queries (zero sibling TS imports). */
@Injectable()
export class SuperadminAffiliatesPayoutHistoryReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Queries paginated affiliate payout history joined read-only with partner name (includes soft-deleted partners). */
  async listPayoutHistory(
    filter: PayoutHistoryListFilter,
  ): Promise<{ rows: RawAffiliatePayoutRow[]; total: number }> {
    const dataSource = await this.masterDb.getDataSource();
    const clauses: string[] = ['p."deleted_at" IS NULL'];
    const params: unknown[] = [];

    if (filter.search) {
      params.push(`%${escapeLikePattern(filter.search)}%`);
      const idx = params.length;
      clauses.push(
        `(COALESCE(a."name", '') ILIKE $${idx} ESCAPE '\\' OR p."affiliate_id"::text ILIKE $${idx} ESCAPE '\\' OR COALESCE(p."reference_code", '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    if (filter.status === 'COMPLETED') {
      clauses.push(`p."status" = 'PAID'`);
    } else if (filter.status === 'PENDING') {
      clauses.push(`p."status" IN ('PENDING', 'PROCESSING', 'FAILED')`);
    }

    const whereSql = clauses.join(' AND ');
    const countRows: unknown = await dataSource.query(
      `SELECT COUNT(*)::int AS "total"
       FROM "platform_affiliate_payouts" p
       LEFT JOIN "platform_affiliates" a ON a."id" = p."affiliate_id"
       WHERE ${whereSql}`,
      params,
    );
    const total =
      Array.isArray(countRows) && countRows.length > 0
        ? Number((countRows[0] as { total: number | string }).total)
        : 0;

    const sortExpr = PAYOUT_SORT_COLUMNS[filter.sortBy];
    const sortDir = filter.sortOrder === 'ASC' ? 'ASC' : 'DESC';
    const offset = (filter.page - 1) * filter.limit;
    const listParams = [...params, filter.limit, offset];
    const limitIdx = listParams.length - 1;
    const offsetIdx = listParams.length;

    const rows: unknown = await dataSource.query(
      `SELECT
         p."id",
         p."affiliate_id",
         a."name" AS "affiliate_name",
         p."amount_minor"::text AS "amount_minor",
         p."currency",
         p."method"::text AS "method",
         p."reference_code",
         p."status"::text AS "status",
         p."paid_at",
         p."created_at"
       FROM "platform_affiliate_payouts" p
       LEFT JOIN "platform_affiliates" a ON a."id" = p."affiliate_id"
       WHERE ${whereSql}
       ORDER BY ${sortExpr} ${sortDir}, p."id" ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listParams,
    );

    return {
      rows: Array.isArray(rows) ? (rows as RawAffiliatePayoutRow[]) : [],
      total,
    };
  }
}
