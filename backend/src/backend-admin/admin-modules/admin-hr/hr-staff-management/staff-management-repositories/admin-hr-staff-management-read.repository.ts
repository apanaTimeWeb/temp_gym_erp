// RESPONSIBILITY: Parameterized TENANT_DB read queries for staff directory, detail, and branch lookup (Rules 0G, 7, 39B, 70).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TenantDataSourceManagerService -> TENANT_DB (read-only finance sums).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  HR_STAFF_PATTERNS,
  STAFF_SORT_COLUMN_MAP,
  type StaffSortKey,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-constants/admin-hr-staff-management.constants';

import type {
  RawBranchLookupRow,
  RawStaffRow,
} from '@/backend-admin/admin-modules/admin-hr/hr-staff-management/staff-management-types/admin-hr-staff-management.types';
import type { EntityManager } from 'typeorm';

const STAFF_SELECT_COLUMNS = `
  s."id", s."gym_id", s."primary_branch_id", b."name" AS "branch_name",
  s."employee_code", s."full_name", s."email", s."phone", s."role_code",
  s."gender", s."address", s."salary_minor", s."currency", s."salary_type",
  s."payment_cycle", s."aadhaar_encrypted", s."bank_account_encrypted",
  s."upi_id_encrypted", s."pan_encrypted", s."bank_name", s."ifsc_code",
  s."emergency_contact_name", s."emergency_contact_phone", s."department",
  s."contract_type", s."certifications", s."status", s."joined_date",
  s."termination_date", s."created_at",
  COALESCE((
    SELECT ARRAY_AGG(bs."branch_id"::text ORDER BY bs."is_primary" DESC, bs."created_at" ASC)
    FROM "branch_staff" bs
    WHERE bs."staff_id" = s."id" AND bs."gym_id" = s."gym_id" AND bs."deleted_at" IS NULL
  ), ARRAY[s."primary_branch_id"::text]) AS "assigned_branches",
  COALESCE((
    SELECT SUM(sa."amount_minor")
    FROM "salary_advances" sa
    WHERE sa."staff_id" = s."id" AND sa."gym_id" = s."gym_id"
      AND sa."deleted_at" IS NULL AND sa."status" IN ('APPROVED', 'DISBURSED')
  ), 0) AS "advance_salary_minor",
  COALESCE((
    SELECT SUM(GREATEST(sd."due_minor" - sd."settled_minor", 0))
    FROM "staff_dues" sd
    WHERE sd."staff_id" = s."id" AND sd."gym_id" = s."gym_id"
      AND sd."deleted_at" IS NULL AND sd."status" IN ('OPEN', 'PARTIAL')
  ), 0) AS "current_due_minor"
`;

/** Query filter input strictly validated by DTO before entering repository. */
export interface StaffListFilterInput {
  readonly gymId: string;
  readonly search?: string;
  readonly role?: string;
  readonly branch?: string;
  readonly branchId?: string;
  readonly sortKey: StaffSortKey;
  readonly sortDir: 'asc' | 'desc';
  readonly page: number;
  readonly limit: number;
}

/** Read repository enforcing gym_id isolation, allowlisted sorts, and statement_timeout reset. */
@Injectable()
export class AdminHrStaffManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Executes paginated, filtered, stably-sorted staff query with accurate total count. */
  async findPaginated(input: StaffListFilterInput): Promise<{ rows: RawStaffRow[]; total: number }> {
    const params: unknown[] = [input.gymId];
    const where: string[] = ['s."gym_id" = $1::uuid', 's."deleted_at" IS NULL'];

    if (input.search && input.search.trim().length > 0) {
      const escapedSearch = input.search.trim().replace(/[\\%_]/g, '\\$&');
      params.push(`%${escapedSearch}%`);
      const idx = params.length;
      where.push(
        `(s."full_name" ILIKE $${idx} ESCAPE '\\' OR s."employee_code" ILIKE $${idx} ESCAPE '\\' OR s."role_code" ILIKE $${idx} ESCAPE '\\' OR s."phone" ILIKE $${idx} ESCAPE '\\' OR b."name" ILIKE $${idx} ESCAPE '\\')`,
      );
    }
    if (input.role && input.role !== 'All') {
      params.push(input.role.trim());
      where.push(`LOWER(s."role_code") = LOWER($${params.length})`);
    }
    if (input.branch && input.branch !== 'All') {
      params.push(input.branch.trim());
      where.push(`LOWER(b."name") = LOWER($${params.length})`);
    }
    if (input.branchId && input.branchId !== 'all' && HR_STAFF_PATTERNS.UUID.test(input.branchId)) {
      params.push(input.branchId);
      const idx = params.length;
      where.push(
        `(s."primary_branch_id" = $${idx}::uuid OR EXISTS (SELECT 1 FROM "branch_staff" bf WHERE bf."staff_id" = s."id" AND bf."gym_id" = s."gym_id" AND bf."branch_id" = $${idx}::uuid AND bf."deleted_at" IS NULL))`,
      );
    }

    const whereSql = where.join(' AND ');
    const orderCol = STAFF_SORT_COLUMN_MAP[input.sortKey];
    const orderDir = input.sortDir === 'desc' ? 'DESC' : 'ASC';
    const countSql = `SELECT COUNT(*)::int AS "total" FROM "staff" s INNER JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = s."gym_id" WHERE ${whereSql}`;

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
        SELECT ${STAFF_SELECT_COLUMNS}
        FROM "staff" s
        INNER JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = s."gym_id"
        WHERE ${whereSql}
        ORDER BY ${orderCol} ${orderDir}, s."id" ASC
        LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int
      `;
      const rowsRaw: unknown = await runner.query(listSql, listParams);
      return { rows: extractReturningRows<RawStaffRow>(rowsRaw), total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one active staff record scoped to gymId (optional transactional manager). */
  async findById(gymId: string, staffId: string, manager?: EntityManager): Promise<RawStaffRow | null> {
    const sql = `
      SELECT ${STAFF_SELECT_COLUMNS}
      FROM "staff" s
      INNER JOIN "branches" b ON b."id" = s."primary_branch_id" AND b."gym_id" = s."gym_id"
      WHERE s."gym_id" = $1::uuid AND s."id" = $2::uuid AND s."deleted_at" IS NULL
      LIMIT 1
    `;
    if (manager) {
      const rows: unknown = await manager.query(sql, [gymId, staffId]);
      return extractReturningRows<RawStaffRow>(rows)[0] ?? null;
    }
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const rows: unknown = await runner.query(sql, [gymId, staffId]);
      return extractReturningRows<RawStaffRow>(rows)[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Resolves active branches belonging to caller gymId by UUID or name (read-only). */
  async findActiveBranches(
    manager: EntityManager,
    gymId: string,
    identifiers: readonly string[],
  ): Promise<RawBranchLookupRow[]> {
    if (identifiers.length === 0) return [];
    const uuids = identifiers.filter((val) => HR_STAFF_PATTERNS.UUID.test(val));
    const names = identifiers.filter((val) => !HR_STAFF_PATTERNS.UUID.test(val)).map((v) => v.toLowerCase());
    const rows: unknown = await manager.query(
      `SELECT "id", "name", "currency"
       FROM "branches"
       WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL AND "is_active" = true
         AND (("id" = ANY($2::uuid[])) OR (LOWER("name") = ANY($3::text[])))`,
      [gymId, uuids, names],
    );
    return extractReturningRows<RawBranchLookupRow>(rows);
  }

  /** Returns active branch UUIDs currently assigned to a staff member in TENANT_DB.branch_staff. */
  async findActiveBranchIdsForStaff(
    manager: EntityManager,
    gymId: string,
    staffId: string,
  ): Promise<string[]> {
    const rows: unknown = await manager.query(
      `SELECT bs."branch_id"
       FROM "branch_staff" bs
       INNER JOIN "branches" b ON b."id" = bs."branch_id" AND b."gym_id" = bs."gym_id"
       WHERE bs."gym_id" = $1::uuid AND bs."staff_id" = $2::uuid AND bs."deleted_at" IS NULL AND b."deleted_at" IS NULL`,
      [gymId, staffId],
    );
    return extractReturningRows<{ branch_id: string }>(rows).map((r) => r.branch_id);
  }
}
