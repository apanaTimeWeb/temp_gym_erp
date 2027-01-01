// RESPONSIBILITY: Concern-split TENANT_DB lookup repository for member/staff attendance dropdowns & subject ownership verification (Rules 7, 39A, 56).
// FLOW: QueryService/Orchestrator -> LookupRepository -> scoped TENANT_DB SELECT (zero writes).
import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { ATTENDANCE_PATTERNS } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';

import type {
  RawMemberSnapshotRow,
  RawStaffSnapshotRow,
  SubjectOwnerRow,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-types/manager-attendance-tracking.types';
import type { EntityManager } from 'typeorm';

@Injectable()
export class ManagerAttendanceTrackingLookupRepository {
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

  async findMemberSnapshots(gymId: string, search: string | undefined, status: string | undefined, limit: number): Promise<RawMemberSnapshotRow[]> {
    const params: unknown[] = [gymId];
    const where: string[] = ['m."gym_id" = $1::uuid', 'm."deleted_at" IS NULL'];
    if (status) {
      const dbStatus = status === 'BANNED' ? 'BLACKLISTED' : status === 'SUSPENDED' ? 'INACTIVE' : status;
      if (['ACTIVE', 'FROZEN', 'EXPIRED', 'INACTIVE', 'BLACKLISTED'].includes(dbStatus)) {
        params.push(dbStatus);
        where.push(`m."status" = $${params.length}::"members_status_enum"`);
      }
    }
    if (search && search.trim().length > 0) {
      const trimmed = search.trim();
      const esc = trimmed.replace(/[\\%_]/g, '\\$&');
      if (ATTENDANCE_PATTERNS.UUID.test(trimmed)) {
        params.push(trimmed);
        const uuidIdx = params.length;
        params.push(`%${esc}%`);
        where.push(`(m."id" = $${uuidIdx}::uuid OR m."member_code" ILIKE $${params.length} ESCAPE '\\')`);
      } else {
        params.push(`%${esc}%`);
        where.push(`(m."full_name" ILIKE $${params.length} ESCAPE '\\' OR m."phone" ILIKE $${params.length} ESCAPE '\\' OR m."member_code" ILIKE $${params.length} ESCAPE '\\')`);
      }
    }
    params.push(limit);
    const sql = `
      SELECT m."id", m."full_name", m."phone", m."status"::text AS "status", m."joined_date", sub."plan_name"
      FROM "members" m
      LEFT JOIN LATERAL (
        SELECT mp."name" AS "plan_name" FROM "member_subscriptions" ms
        INNER JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = m."gym_id"
        WHERE ms."gym_id" = m."gym_id" AND ms."member_id" = m."id" AND ms."deleted_at" IS NULL
        ORDER BY (ms."status" = 'ACTIVE') DESC, ms."end_date" DESC LIMIT 1
      ) sub ON true
      WHERE ${where.join(' AND ')}
      ORDER BY m."full_name" ASC, m."id" ASC
      LIMIT $${params.length}::int`;
    return this.withRunner(async (q) => extractReturningRows<RawMemberSnapshotRow>(await q(sql, params)));
  }

  async findStaffSnapshots(gymId: string, search: string | undefined, status: string | undefined, limit: number): Promise<RawStaffSnapshotRow[]> {
    const params: unknown[] = [gymId];
    const where: string[] = ['s."gym_id" = $1::uuid', 's."deleted_at" IS NULL', `s."status" <> 'TERMINATED'`];
    if (status && ['ACTIVE', 'ON_LEAVE', 'INACTIVE'].includes(status)) {
      params.push(status);
      where.push(`s."status" = $${params.length}::"staff_status_enum"`);
    }
    if (search && search.trim().length > 0) {
      const esc = search.trim().replace(/[\\%_]/g, '\\$&');
      params.push(`%${esc}%`);
      where.push(`(s."full_name" ILIKE $${params.length} ESCAPE '\\' OR COALESCE(s."role_code",'') ILIKE $${params.length} ESCAPE '\\' OR COALESCE(s."designation",'') ILIKE $${params.length} ESCAPE '\\')`);
    }
    params.push(limit);
    const sql = `
      SELECT s."id", s."full_name", s."role_code", s."designation", s."phone", s."status"::text AS "status"
      FROM "staff" s
      WHERE ${where.join(' AND ')}
      ORDER BY s."full_name" ASC, s."id" ASC
      LIMIT $${params.length}::int`;
    return this.withRunner(async (q) => extractReturningRows<RawStaffSnapshotRow>(await q(sql, params)));
  }

  async findActiveMemberOwner(manager: EntityManager, gymId: string, memberId: string, branchId: string): Promise<SubjectOwnerRow | null> {
    const raw: unknown = await manager.query(
      `SELECT m."id", m."branch_id", m."full_name", m."status"::text AS "status",
              (m."status" = 'BLACKLISTED' OR EXISTS (
                SELECT 1 FROM "member_blacklist_entries" b
                WHERE b."gym_id" = $1::uuid AND b."member_id" = m."id"
                  AND b."is_active" = true AND b."deleted_at" IS NULL
                  AND (b."scope" = 'GLOBAL' OR b."branch_id" = $3::uuid OR b."assigned_branch_ids" @> jsonb_build_array($3::text))
              )) AS "is_blacklisted"
       FROM "members" m
       WHERE m."gym_id" = $1::uuid AND m."id" = $2::uuid AND m."branch_id" = $3::uuid AND m."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, memberId, branchId],
    );
    return extractReturningRows<SubjectOwnerRow>(raw)[0] ?? null;
  }

  async findActiveStaffOwner(
    manager: EntityManager,
    gymId: string,
    staffId: string,
    branchId: string,
    requireActive = true,
  ): Promise<SubjectOwnerRow | null> {
    const statusClause = requireActive ? `AND s."status" = 'ACTIVE'` : `AND s."status" <> 'TERMINATED'`;
    const raw: unknown = await manager.query(
      `SELECT s."id", s."primary_branch_id" AS "branch_id", s."full_name", s."role_code"
       FROM "staff" s
       WHERE s."gym_id" = $1::uuid AND s."id" = $2::uuid AND s."deleted_at" IS NULL
         ${statusClause}
         AND (
           s."primary_branch_id" = $3::uuid
           OR EXISTS (
             SELECT 1 FROM "branch_staff" bs
             WHERE bs."gym_id" = $1::uuid AND bs."staff_id" = s."id" AND bs."branch_id" = $3::uuid AND bs."deleted_at" IS NULL
           )
         )
       LIMIT 1`,
      [gymId, staffId, branchId],
    );
    return extractReturningRows<SubjectOwnerRow>(raw)[0] ?? null;
  }
}
