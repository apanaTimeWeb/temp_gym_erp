// RESPONSIBILITY: Concern-split TENANT_DB read queries for members list, detail, stats, and business_timezone (Rules 7, 21, 71, 109).
// FLOW: QueryService -> ReadRepository -> TENANT_DB.members with lateral latest subscription & plan/workout/diet IDs (zero N+1).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { MANAGER_MEMBERS_SORT_COLUMNS } from '@/backend-manager/manager-modules/manager-members/members-directory/directory-constants/manager-members-directory.constants';
import {
  escapeLikePattern,
  mapFeMemberStatusToDb,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-domain/manager-members-directory.domain';

import type {
  MemberFilterCriteria,
  MemberStatsWireData,
  RawMemberRow,
} from '@/backend-manager/manager-modules/manager-members/members-directory/directory-types/manager-members-directory.types';
import type { QueryRunner } from 'typeorm';

const MEMBER_FROM_SQL = `
  FROM "members" m
  LEFT JOIN "branches" b ON b."id" = m."branch_id" AND b."gym_id" = m."gym_id" AND b."deleted_at" IS NULL
  LEFT JOIN LATERAL (
    SELECT ms."plan_id", ms."start_date", ms."end_date", ms."freeze_until"
    FROM "member_subscriptions" ms
    WHERE ms."member_id" = m."id" AND ms."gym_id" = m."gym_id" AND ms."deleted_at" IS NULL
    ORDER BY ms."end_date" DESC, ms."created_at" DESC LIMIT 1
  ) sub ON true
  LEFT JOIN LATERAL (
    SELECT ad."diet_plan_id" FROM "assigned_diet_plans" ad
    WHERE ad."member_id" = m."id" AND ad."gym_id" = m."gym_id" AND ad."deleted_at" IS NULL
    ORDER BY ad."start_date" DESC, ad."created_at" DESC LIMIT 1
  ) adp ON true
  LEFT JOIN LATERAL (
    SELECT aw."workout_plan_id" FROM "assigned_workout_plans" aw
    WHERE aw."member_id" = m."id" AND aw."gym_id" = m."gym_id" AND aw."deleted_at" IS NULL
    ORDER BY aw."start_date" DESC, aw."created_at" DESC LIMIT 1
  ) awp ON true`;

const MEMBER_SELECT_COLS = `
  m."id", m."member_code", m."full_name", m."email", m."phone", m."gender",
  m."date_of_birth", m."address", m."blood_group", m."medical_history",
  m."emergency_contact_name", m."emergency_contact_phone", m."photo_url",
  m."referral_source", m."cached_paid_minor", m."cached_due_minor",
  m."status", m."joined_date", m."created_at", b."name" AS "branch_name",
  sub."plan_id", sub."start_date" AS "sub_start_date", sub."end_date" AS "sub_end_date",
  sub."freeze_until", adp."diet_plan_id" AS "assigned_diet_id", awp."workout_plan_id" AS "assigned_workout_id"`;

/** Read-only repository serving scoped members directory list, detail, and KPI stats. */
@Injectable()
export class ManagerMembersDirectoryReadRepository {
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

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback (Rule 71). */
  async findBusinessTimezone(gymId: string): Promise<string> {
    return this.withRunner(async (runner) => {
      const raw: unknown = await runner.query(
        `SELECT ts."business_timezone" FROM "tenant_settings" ts WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL LIMIT 1`,
        [gymId],
      );
      const tz = extractReturningRows<{ business_timezone?: string }>(raw)[0]?.business_timezone;
      return tz && isValidIanaTimezone(tz) ? tz : 'Asia/Kolkata';
    });
  }

  /** Fetches filtered, sorted, paginated member rows plus exact total count. */
  async findPaginated(input: MemberFilterCriteria): Promise<{ rows: RawMemberRow[]; total: number }> {
    const { whereSql, params } = this.buildWhereClause(input);
    const orderCol = MANAGER_MEMBERS_SORT_COLUMNS[input.sortBy] ?? 'm."full_name"';
    const orderDir = input.sortOrder === 'desc' ? 'DESC' : 'ASC';

    return this.withRunner(async (runner) => {
      const countRaw: unknown = await runner.query(`SELECT COUNT(*)::int AS "total" ${MEMBER_FROM_SQL} WHERE ${whereSql}`, params);
      const total = Number(extractReturningRows<{ total: number }>(countRaw)[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const listParams = [...params, input.limit, (input.page - 1) * input.limit];
      const rowsRaw: unknown = await runner.query(
        `SELECT ${MEMBER_SELECT_COLS} ${MEMBER_FROM_SQL} WHERE ${whereSql}
         ORDER BY ${orderCol} ${orderDir} NULLS LAST, m."id" ASC
         LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int`,
        listParams,
      );
      return { rows: extractReturningRows<RawMemberRow>(rowsRaw), total };
    });
  }

  /** Fetches one active member record strictly within caller gym+branch scope. */
  async findById(gymId: string, branchId: string, id: string): Promise<RawMemberRow | null> {
    return this.withRunner(async (runner) => {
      const raw: unknown = await runner.query(
        `SELECT ${MEMBER_SELECT_COLS} ${MEMBER_FROM_SQL}
         WHERE m."id" = $1::uuid AND m."gym_id" = $2::uuid AND m."branch_id" = $3::uuid AND m."deleted_at" IS NULL
         LIMIT 1`,
        [id, gymId, branchId],
      );
      return extractReturningRows<RawMemberRow>(raw)[0] ?? null;
    });
  }

  /** Aggregates exact branch member KPI counts. */
  async fetchStats(gymId: string, branchId: string): Promise<MemberStatsWireData> {
    return this.withRunner(async (runner) => {
      const raw: unknown = await runner.query(
        `SELECT COUNT(*)::int AS "total",
                COUNT(*) FILTER (WHERE m."status" = 'ACTIVE' AND m."cached_due_minor" = 0)::int AS "active",
                COUNT(*) FILTER (WHERE m."status" = 'ACTIVE' AND m."cached_due_minor" > 0)::int AS "pending",
                COUNT(*) FILTER (WHERE m."status" = 'EXPIRED')::int AS "expired",
                COUNT(*) FILTER (WHERE m."status" = 'BLACKLISTED')::int AS "blacklisted"
         FROM "members" m
         WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL`,
        [gymId, branchId],
      );
      const row = extractReturningRows<MemberStatsWireData>(raw)[0];
      return {
        total: Number(row?.total ?? 0),
        active: Number(row?.active ?? 0),
        pending: Number(row?.pending ?? 0),
        expired: Number(row?.expired ?? 0),
        blacklisted: Number(row?.blacklisted ?? 0),
      };
    });
  }

  private buildWhereClause(input: MemberFilterCriteria): { whereSql: string; params: unknown[] } {
    const params: unknown[] = [input.gymId, input.branchId];
    const where: string[] = ['m."gym_id" = $1::uuid', 'm."branch_id" = $2::uuid', 'm."deleted_at" IS NULL'];
    if (input.status === 'PENDING') {
      where.push(`m."status" = 'ACTIVE' AND m."cached_due_minor" > 0`);
    } else if (input.status === 'ACTIVE') {
      where.push(`m."status" = 'ACTIVE' AND m."cached_due_minor" = 0`);
    } else if (input.status) {
      params.push(mapFeMemberStatusToDb(input.status));
      where.push(`m."status" = $${params.length}::"members_status_enum"`);
    }
    if (input.gender) {
      params.push(input.gender);
      where.push(`UPPER(COALESCE(m."gender", '')) = $${params.length}`);
    }
    if (input.planId) {
      params.push(input.planId);
      where.push(`sub."plan_id" = $${params.length}::uuid`);
    }
    if (input.expiryFrom) {
      params.push(input.expiryFrom);
      where.push(`sub."end_date" >= $${params.length}::date`);
    }
    if (input.expiryTo) {
      params.push(input.expiryTo);
      where.push(`sub."end_date" <= $${params.length}::date`);
    }
    if (input.search) {
      params.push(`%${escapeLikePattern(input.search)}%`);
      const i = params.length;
      where.push(`(m."full_name" ILIKE $${i} ESCAPE '\\' OR m."phone" ILIKE $${i} ESCAPE '\\' OR COALESCE(m."email", '') ILIKE $${i} ESCAPE '\\' OR m."member_code" ILIKE $${i} ESCAPE '\\')`);
    }
    return { whereSql: where.join(' AND '), params };
  }
}
