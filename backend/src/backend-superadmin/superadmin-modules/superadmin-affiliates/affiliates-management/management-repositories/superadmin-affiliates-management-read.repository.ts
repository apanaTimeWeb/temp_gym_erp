// RESPONSIBILITY: Parameterized read-only SQL queries for MASTER_DB.platform_affiliates (Rules 7, 10, 39A, 94).
// FLOW: Orchestrator -> ReadRepository -> scoped parameterized PostgreSQL queries -> RawPlatformAffiliateRow[].

import { Injectable } from '@nestjs/common';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { AFFILIATE_SORT_COLUMNS } from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';

import type {
  AffiliateListFilter,
  RawPlatformAffiliateRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-types/superadmin-affiliates-management.types';

const SELECT_COLUMNS = `
  "id", "code", "name", "email", "phone", "currency",
  "commission_bps", "total_referred", "referral_count",
  "commission_earned_minor"::text AS "commission_earned_minor",
  "pending_payout_minor"::text AS "pending_payout_minor",
  "payout_details_encrypted", "status"::text AS "status",
  "created_at", "updated_at"
`;

/** Escapes SQL LIKE wildcards so literal %, _, and \ characters match safely. */
function escapeLikePattern(raw: string): string {
  return raw.replace(/\\/g, '\\\\').replace(/%/g, '\\%').replace(/_/g, '\\_');
}

/** Converts YYYY-MM-DD end date into exclusive next-day UTC midnight ISO string. */
function nextUtcDayIso(dateOnly: string): string {
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString();
}

/** Read repository owning filtered pagination and detail lookups for platform_affiliates. */
@Injectable()
export class SuperadminAffiliatesManagementReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Queries filtered, stably sorted affiliate rows plus authoritative total count. */
  async listAffiliates(
    filter: AffiliateListFilter,
  ): Promise<{ rows: RawPlatformAffiliateRow[]; total: number }> {
    const dataSource = await this.masterDb.getDataSource();
    const clauses: string[] = ['"deleted_at" IS NULL'];
    const params: unknown[] = [];

    if (filter.search) {
      params.push(`%${escapeLikePattern(filter.search)}%`);
      const idx = params.length;
      clauses.push(
        `("name" ILIKE $${idx} ESCAPE '\\' OR "email" ILIKE $${idx} ESCAPE '\\' OR "code" ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    if (filter.status === 'ACTIVE') {
      clauses.push(`"status" = 'ACTIVE'`);
    } else if (filter.status === 'INACTIVE') {
      clauses.push(`"status" IN ('INACTIVE', 'PAUSED', 'BLOCKED')`);
    }

    if (filter.startDate) {
      params.push(`${filter.startDate}T00:00:00.000Z`);
      clauses.push(`"created_at" >= $${params.length}::timestamptz`);
    }

    if (filter.endDate) {
      params.push(nextUtcDayIso(filter.endDate));
      clauses.push(`"created_at" < $${params.length}::timestamptz`);
    }

    const whereSql = clauses.join(' AND ');
    const countRows: unknown = await dataSource.query(
      `SELECT COUNT(*)::int AS "total" FROM "platform_affiliates" WHERE ${whereSql}`,
      params,
    );
    const total =
      Array.isArray(countRows) && countRows.length > 0
        ? Number((countRows[0] as { total: number | string }).total)
        : 0;

    const sortColumn = AFFILIATE_SORT_COLUMNS[filter.sortBy];
    const sortDir = filter.sortOrder === 'ASC' ? 'ASC' : 'DESC';
    const offset = (filter.page - 1) * filter.limit;
    const listParams = [...params, filter.limit, offset];
    const limitIdx = listParams.length - 1;
    const offsetIdx = listParams.length;

    const rows: unknown = await dataSource.query(
      `SELECT ${SELECT_COLUMNS}
       FROM "platform_affiliates"
       WHERE ${whereSql}
       ORDER BY ${sortColumn} ${sortDir}, "id" ASC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listParams,
    );

    return {
      rows: Array.isArray(rows) ? (rows as RawPlatformAffiliateRow[]) : [],
      total,
    };
  }

  /** Loads a single non-deleted affiliate partner by UUID. */
  async findById(id: string): Promise<RawPlatformAffiliateRow | null> {
    const dataSource = await this.masterDb.getDataSource();
    const rows: unknown = await dataSource.query(
      `SELECT ${SELECT_COLUMNS}
       FROM "platform_affiliates"
       WHERE "id" = $1 AND "deleted_at" IS NULL
       LIMIT 1`,
      [id],
    );
    if (!Array.isArray(rows) || rows.length === 0) {
      return null;
    }
    return rows[0] as RawPlatformAffiliateRow;
  }
}
