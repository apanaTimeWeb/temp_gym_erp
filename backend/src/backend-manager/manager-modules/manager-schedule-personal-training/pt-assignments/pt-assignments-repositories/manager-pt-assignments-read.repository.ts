// RESPONSIBILITY: Branch-scoped read SQL repository for pt_packages, pt_assignments & member/trainer lookups (Rules 7, 39A, 56, 63, 75, 89).
// FLOW: QueryService / Orchestrator -> ReadRepo -> single bounded QueryRunner -> TENANT_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { escapePtLikePattern } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-domain/manager-pt-assignments.domain';
import { PtPackageEntity } from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-repositories/pt-package.entity';

import type {
  PtAssignmentJoinedRow,
  PtAssignmentListFilter,
  PtMemberLookup,
  PtTrainerLookup,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-types/manager-pt-assignments.types';
import type { EntityManager, QueryRunner } from 'typeorm';

const SELECT_ASSIGNMENT_COLUMNS = `
  a."id", a."gym_id", a."branch_id",
  a."member_id", m."full_name" AS "member_name",
  a."trainer_staff_id", s."full_name" AS "trainer_name",
  a."package_id", p."name" AS "package_name",
  a."total_sessions", a."completed_sessions", a."remaining_sessions",
  a."start_date", a."end_date", a."next_session_date",
  a."payment_status", a."amount_paid_minor", a."price_minor",
  a."currency", a."status", a."created_at"
`;

/** Parameterized read repository enforcing gymId + branchId + soft-delete predicates on one bounded runner. */
@Injectable()
export class ManagerPtAssignmentsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async withRunner<T>(work: (runner: QueryRunner) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await work(runner);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Lists active PT packages scoped strictly to caller branch. */
  async findPackages(gymId: string, branchId: string): Promise<PtPackageEntity[]> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return ds.getRepository(PtPackageEntity).find({
      where: { gymId, branchId },
      order: { priceMinor: 'ASC', name: 'ASC' },
    });
  }

  /** Finds a single PT package inside caller branch scope (used inside TX on assignment create). */
  async findPackageById(manager: EntityManager, gymId: string, branchId: string, packageId: string): Promise<PtPackageEntity | null> {
    return manager.getRepository(PtPackageEntity).findOne({ where: { id: packageId, gymId, branchId } });
  }

  /** Fetches paginated PT assignments joined read-only with members, staff & pt_packages (short-circuits when total === 0). */
  async findPaginatedAssignments(filter: PtAssignmentListFilter): Promise<{ rows: PtAssignmentJoinedRow[]; total: number }> {
    const clauses: string[] = ['a."gym_id" = $1::uuid', 'a."branch_id" = $2::uuid', 'a."deleted_at" IS NULL'];
    const params: unknown[] = [filter.gymId, filter.branchId];

    if (filter.status) {
      params.push(filter.status);
      clauses.push(`a."status" = $${params.length}::pt_assignments_status_enum`);
    }
    if (filter.trainerId) {
      params.push(filter.trainerId);
      clauses.push(`a."trainer_staff_id" = $${params.length}::uuid`);
    }
    if (filter.search && filter.search.trim().length > 0) {
      params.push(`%${escapePtLikePattern(filter.search.trim())}%`);
      const idx = params.length;
      clauses.push(
        `(COALESCE(m."full_name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(s."full_name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(p."name", '') ILIKE $${idx} ESCAPE '\\')`,
      );
    }

    const whereSql = clauses.join(' AND ');
    const offset = (filter.page - 1) * filter.limit;
    return this.withRunner(async (runner) => {
      const countRows: Array<{ total: string }> = await runner.query(
        `SELECT COUNT(*)::text AS "total"
         FROM "pt_assignments" a
         LEFT JOIN "members" m ON m."id" = a."member_id" AND m."gym_id" = a."gym_id"
         LEFT JOIN "staff" s ON s."id" = a."trainer_staff_id" AND s."gym_id" = a."gym_id"
         LEFT JOIN "pt_packages" p ON p."id" = a."package_id" AND p."gym_id" = a."gym_id"
         WHERE ${whereSql}`,
        params,
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const rows: PtAssignmentJoinedRow[] = await runner.query(
        `SELECT ${SELECT_ASSIGNMENT_COLUMNS}
         FROM "pt_assignments" a
         LEFT JOIN "members" m ON m."id" = a."member_id" AND m."gym_id" = a."gym_id"
         LEFT JOIN "staff" s ON s."id" = a."trainer_staff_id" AND s."gym_id" = a."gym_id"
         LEFT JOIN "pt_packages" p ON p."id" = a."package_id" AND p."gym_id" = a."gym_id"
         WHERE ${whereSql}
         ORDER BY a."created_at" DESC, a."id" DESC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, filter.limit, offset],
      );
      return { rows, total };
    });
  }

  /** Fetches a single joined PT assignment strictly scoped to caller branch. */
  async findAssignmentById(gymId: string, branchId: string, id: string, manager?: EntityManager): Promise<PtAssignmentJoinedRow | null> {
    const sql = `SELECT ${SELECT_ASSIGNMENT_COLUMNS}
       FROM "pt_assignments" a
       LEFT JOIN "members" m ON m."id" = a."member_id" AND m."gym_id" = a."gym_id"
       LEFT JOIN "staff" s ON s."id" = a."trainer_staff_id" AND s."gym_id" = a."gym_id"
       LEFT JOIN "pt_packages" p ON p."id" = a."package_id" AND p."gym_id" = a."gym_id"
       WHERE a."gym_id" = $1::uuid AND a."branch_id" = $2::uuid AND a."id" = $3::uuid AND a."deleted_at" IS NULL
       LIMIT 1`;
    if (manager) {
      const rows: PtAssignmentJoinedRow[] = await manager.query(sql, [gymId, branchId, id]);
      return rows[0] ?? null;
    }
    return this.withRunner(async (runner) => {
      const rows: PtAssignmentJoinedRow[] = await runner.query(sql, [gymId, branchId, id]);
      return rows[0] ?? null;
    });
  }

  /** Read-only branch member lookup validating member exists and checking status & branch/global blacklist. */
  async findMemberInBranch(manager: EntityManager, gymId: string, branchId: string, memberId: string): Promise<PtMemberLookup | null> {
    const rows: Array<{ id: string; full_name: string; status: string; is_blacklisted?: boolean }> = await manager.query(
      `SELECT m."id", m."full_name", m."status"::text AS "status",
              (m."status" = 'BLACKLISTED' OR EXISTS (
                SELECT 1 FROM "member_blacklist_entries" b
                WHERE b."gym_id" = $1::uuid AND b."member_id" = m."id"
                  AND b."is_active" = true AND b."lifted_at" IS NULL AND b."deleted_at" IS NULL
                  AND (b."scope" = 'GLOBAL' OR b."branch_id" = $2::uuid OR b."assigned_branch_ids" @> jsonb_build_array($2::text))
              )) AS "is_blacklisted"
       FROM "members" m
       WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."id" = $3::uuid AND m."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, branchId, memberId],
    );
    const row = rows[0];
    return row ? { id: row.id, fullName: row.full_name, status: row.status, isBlacklisted: Boolean(row.is_blacklisted) } : null;
  }

  /** Checks whether a member ID is blacklisted globally or for the caller branch (including soft-deleted banned members). */
  async isMemberBlacklistedInBranch(manager: EntityManager, gymId: string, branchId: string, memberId: string): Promise<boolean> {
    const rows: Array<{ blocked: boolean }> = await manager.query(
      `SELECT EXISTS(
         SELECT 1 FROM "members" m
         WHERE m."gym_id" = $1::uuid AND m."id" = $3::uuid
           AND (m."status" = 'BLACKLISTED' OR EXISTS (
             SELECT 1 FROM "member_blacklist_entries" b
             WHERE b."gym_id" = $1::uuid AND b."member_id" = m."id"
               AND b."is_active" = true AND b."deleted_at" IS NULL
               AND (b."scope" = 'GLOBAL' OR b."branch_id" = $2::uuid OR b."assigned_branch_ids" @> jsonb_build_array($2::text))
           ))
       ) AS "blocked"`,
      [gymId, branchId, memberId],
    );
    return rows[0]?.blocked === true;
  }

  /** Reads tenant IANA business_timezone from tenant_settings (fallback Asia/Kolkata). */
  async findBusinessTimezone(manager: EntityManager, gymId: string): Promise<string> {
    const rows: Array<{ business_timezone?: string | null }> = await manager.query(
      `SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."setting_key" = 'general' AND ts."deleted_at" IS NULL LIMIT 1`,
      [gymId],
    );
    const rawTz = rows[0]?.business_timezone?.trim();
    return rawTz && isValidIanaTimezone(rawTz) ? rawTz : 'Asia/Kolkata';
  }

  /** Read-only branch trainer lookup validating staff is assigned to branch. */
  async findTrainerInBranch(manager: EntityManager, gymId: string, branchId: string, trainerId: string): Promise<PtTrainerLookup | null> {
    const rows: Array<{ id: string; full_name: string; status: string }> = await manager.query(
      `SELECT s."id", s."full_name", s."status"
       FROM "branch_staff" bs
       INNER JOIN "staff" s ON s."id" = bs."staff_id" AND s."gym_id" = bs."gym_id" AND s."deleted_at" IS NULL
       WHERE bs."gym_id" = $1::uuid AND bs."branch_id" = $2::uuid AND s."id" = $3::uuid AND bs."deleted_at" IS NULL LIMIT 1`,
      [gymId, branchId, trainerId],
    );
    const row = rows[0];
    return row ? { id: row.id, fullName: row.full_name, status: row.status } : null;
  }
}
