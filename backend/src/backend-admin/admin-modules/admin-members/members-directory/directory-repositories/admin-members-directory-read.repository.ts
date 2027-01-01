// RESPONSIBILITY: Parameterized TENANT_DB read queries for member directory list, detail, and CSV export (Rules 0G, 7, 39B, 70).
// FLOW: QueryService -> ReadRepo -> TenantDataSourceManagerService -> TENANT_DB (zero writes to members or sibling tables).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  MEMBER_SORT_COLUMN_MAP,
  MEMBERS_DIR_LIMITS,
  type MemberSortKey,
  type SortDirection,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-constants/admin-members-directory.constants';
import {
  buildMemberWhereClause,
  MEMBER_ENRICHED_JOINS,
  MEMBER_SELECT_COLUMNS,
  MEMBER_SUB_AND_BRANCH_JOINS,
  type MemberFilterQueryInput,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-repositories/admin-members-directory-sql.utils';

import type {
  RawMemberExportRow,
  RawMemberRow,
} from '@/backend-admin/admin-modules/admin-members/members-directory/directory-types/admin-members-directory.types';

/** Validated list query input including pagination and allowlisted sort options. */
export interface MemberListQueryInput extends MemberFilterQueryInput {
  readonly sortKey: MemberSortKey;
  readonly sortDir: SortDirection;
  readonly page: number;
  readonly limit: number;
}

/** Read repository enforcing gym_id isolation, allowlisted sorts, and statement_timeout reset. */
@Injectable()
export class AdminMembersDirectoryReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Queries paginated member rows and exact filtered count in one pooled session. */
  async findPaginated(input: MemberListQueryInput): Promise<{ rows: RawMemberRow[]; total: number }> {
    const { whereSql, params } = buildMemberWhereClause(input);
    const orderCol = MEMBER_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'desc' ? 'DESC' : 'ASC';
    const countSql = `SELECT COUNT(*)::int AS "total" FROM "members" m ${MEMBER_SUB_AND_BRANCH_JOINS} WHERE ${whereSql}`;

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const countRaw: unknown = await runner.query(countSql, params);
      const total = Number(extractReturningRows<{ total: number }>(countRaw)[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const offset = (input.page - 1) * input.limit;
      const listParams = [...params, input.limit, offset];
      const listSql = `
        SELECT ${MEMBER_SELECT_COLUMNS}
        FROM "members" m
        ${MEMBER_ENRICHED_JOINS}
        WHERE ${whereSql}
        ORDER BY ${orderCol} ${orderDir} NULLS LAST, m."id" ASC
        LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int
      `;
      const rowsRaw: unknown = await runner.query(listSql, listParams);
      return { rows: extractReturningRows<RawMemberRow>(rowsRaw), total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one active member record strictly scoped by `(gymId, memberId)`. */
  async findById(gymId: string, memberId: string): Promise<RawMemberRow | null> {
    const sql = `
      SELECT ${MEMBER_SELECT_COLUMNS}
      FROM "members" m
      ${MEMBER_ENRICHED_JOINS}
      WHERE m."gym_id" = $1::uuid AND m."id" = $2::uuid AND m."deleted_at" IS NULL
      LIMIT 1
    `;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const raw: unknown = await runner.query(sql, [gymId, memberId]);
      return extractReturningRows<RawMemberRow>(raw)[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Counts and fetches bounded non-PII rows for privacy-minimized CSV export. */
  async findForExport(
    input: MemberFilterQueryInput,
  ): Promise<{ rows: RawMemberExportRow[]; exceededLimit: boolean }> {
    const { whereSql, params } = buildMemberWhereClause(input);
    const countSql = `SELECT COUNT(*)::int AS "total" FROM "members" m ${MEMBER_SUB_AND_BRANCH_JOINS} WHERE ${whereSql}`;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_REPORT_MS}`);
      const countRaw: unknown = await runner.query(countSql, params);
      const total = Number(extractReturningRows<{ total: number }>(countRaw)[0]?.total ?? 0);
      if (total > MEMBERS_DIR_LIMITS.MAX_EXPORT_ROWS) return { rows: [], exceededLimit: true };
      if (total === 0) return { rows: [], exceededLimit: false };

      const exportSql = `
        SELECT m."id", m."full_name", b."name" AS "branch_name", sub."plan_name",
               m."status", m."joined_date" AS "join_date", m."created_at", sub."end_date" AS "expiry_date"
        FROM "members" m
        ${MEMBER_SUB_AND_BRANCH_JOINS}
        WHERE ${whereSql}
        ORDER BY m."full_name" ASC, m."id" ASC
        LIMIT $${params.length + 1}::int
      `;
      const raw: unknown = await runner.query(exportSql, [...params, MEMBERS_DIR_LIMITS.MAX_EXPORT_ROWS]);
      return { rows: extractReturningRows<RawMemberExportRow>(raw), exceededLimit: false };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
