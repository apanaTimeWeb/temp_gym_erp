// RESPONSIBILITY: Branch-scoped read SQL repository for TENANT_DB.referrals with authorized read-only joins (Rules 7, 39A, 56, 89).
// FLOW: QueryService / Orchestrator -> ReadRepo -> TenantDataSourceManagerService -> TENANT_DB.
// ARCHITECTURE-EXCEPTION: Rule 75 [cohesive branch-scoped referral reads + global/branch blacklist lookups within 1.5x cap] [2027-06-30]

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { isValidIanaTimezone } from '@/core/utils/date-timezone.utils';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  REFERRAL_DEFAULT_CURRENCY,
  REFERRAL_PATTERNS,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards.constants';
import {
  computeConversionRate,
  escapeIlikePattern,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-domain/manager-referrals-rewards.domain';

import type {
  ReferralJoinedRow,
  ReferralKpisWire,
  ReferralListFilter,
  ReferrerMemberLookup,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-types/manager-referrals-rewards.types';
import type { EntityManager, QueryRunner } from 'typeorm';

const SELECT_REFERRAL_COLUMNS = `
  r."id", r."gym_id", r."branch_id", r."referrer_member_id",
  m."full_name" AS "referrer_name", m."member_code" AS "referrer_code",
  r."source_id", r."referred_name", r."referee_phone",
  r."status", r."reward_status", r."reward_type",
  r."reward_minor", r."currency", r."reward_expiry_date",
  r."converted_at", r."plan_joined", r."claimed_at",
  r."claimed_by_id", r."created_by_id", r."created_at", r."updated_at"
`;

/** Parameterized read repository enforcing gymId + branchId + soft-delete predicates on every query. */
@Injectable()
export class ManagerReferralsRewardsReadRepository {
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
  async getTenantTimezone(gymId: string): Promise<string> {
    return this.withRunner(async (runner) => {
      const rows = extractReturningRows<{ business_timezone?: string }>(
        await runner.query(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL ORDER BY "updated_at" DESC LIMIT 1`,
          [gymId],
        ),
      );
      const tz = rows[0]?.business_timezone;
      return tz && isValidIanaTimezone(tz) ? tz : 'Asia/Kolkata';
    });
  }

  /** Computes authoritative live referral KPIs directly from TENANT_DB.referrals rows. */
  async fetchKpis(gymId: string, branchId: string): Promise<ReferralKpisWire> {
    return this.withRunner(async (runner) => {
      const rows = extractReturningRows<{
        total_referrals: string; total_converted: string; pending_rewards: string; claimed_rewards: string; paid_out_minor: string;
      }>(
        await runner.query(
          `SELECT COUNT(*)::text AS "total_referrals", COUNT(*) FILTER (WHERE "status" = 'JOINED')::text AS "total_converted",
             COUNT(*) FILTER (WHERE "reward_status" = 'PENDING')::text AS "pending_rewards",
             COUNT(*) FILTER (WHERE "reward_status" = 'CLAIMED')::text AS "claimed_rewards",
             COALESCE(SUM("reward_minor") FILTER (WHERE "reward_status" = 'CLAIMED'), 0)::text AS "paid_out_minor"
           FROM "referrals" WHERE "gym_id" = $1::uuid AND "branch_id" = $2::uuid AND "deleted_at" IS NULL`,
          [gymId, branchId],
        ),
      );
      const agg = rows[0];
      const totalReferrals = Number(agg?.total_referrals ?? 0);
      const totalConverted = Number(agg?.total_converted ?? 0);
      return {
        totalReferrals, totalConverted,
        pendingRewards: Number(agg?.pending_rewards ?? 0),
        claimedRewards: Number(agg?.claimed_rewards ?? 0),
        conversionRate: computeConversionRate(totalConverted, totalReferrals),
        totalRewardsPaidOut: Number(agg?.paid_out_minor ?? 0),
        currency: REFERRAL_DEFAULT_CURRENCY,
      };
    });
  }

  /** Fetches paginated branch referrals joined read-only with members for referrer name/code. */
  async findPaginated(filter: ReferralListFilter): Promise<{ rows: ReferralJoinedRow[]; total: number }> {
    const clauses: string[] = ['r."gym_id" = $1::uuid', 'r."branch_id" = $2::uuid', 'r."deleted_at" IS NULL'];
    const params: unknown[] = [filter.gymId, filter.branchId];
    if (filter.status) {
      params.push(filter.status);
      clauses.push(`r."status" = $${params.length}::referrals_status_enum`);
    }
    if (filter.search && filter.search.trim().length > 0) {
      params.push(`%${escapeIlikePattern(filter.search.trim())}%`);
      const idx = params.length;
      clauses.push(`(r."referred_name" ILIKE $${idx} ESCAPE '\\' OR r."referee_phone" ILIKE $${idx} ESCAPE '\\' OR COALESCE(m."full_name", '') ILIKE $${idx} ESCAPE '\\' OR COALESCE(m."member_code", '') ILIKE $${idx} ESCAPE '\\')`);
    }
    const whereSql = clauses.join(' AND ');
    return this.withRunner(async (runner) => {
      const countRows = extractReturningRows<{ total: string }>(
        await runner.query(`SELECT COUNT(*)::text AS "total" FROM "referrals" r LEFT JOIN "members" m ON m."id" = r."referrer_member_id" AND m."gym_id" = r."gym_id" WHERE ${whereSql}`, params),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };
      const rows = extractReturningRows<ReferralJoinedRow>(
        await runner.query(
          `SELECT ${SELECT_REFERRAL_COLUMNS} FROM "referrals" r LEFT JOIN "members" m ON m."id" = r."referrer_member_id" AND m."gym_id" = r."gym_id"
           WHERE ${whereSql} ORDER BY r."created_at" DESC, r."id" DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
          [...params, filter.limit, (filter.page - 1) * filter.limit],
        ),
      );
      return { rows, total };
    });
  }

  /** Fetches a single referral joined with its referrer member inside caller tenant/branch scope. */
  async findById(gymId: string, branchId: string, id: string, manager?: EntityManager): Promise<ReferralJoinedRow | null> {
    const sql = `SELECT ${SELECT_REFERRAL_COLUMNS} FROM "referrals" r LEFT JOIN "members" m ON m."id" = r."referrer_member_id" AND m."gym_id" = r."gym_id"
      WHERE r."gym_id" = $1::uuid AND r."branch_id" = $2::uuid AND r."id" = $3::uuid AND r."deleted_at" IS NULL LIMIT 1`;
    if (manager) return extractReturningRows<ReferralJoinedRow>(await manager.query(sql, [gymId, branchId, id]))[0] ?? null;
    return this.withRunner(async (runner) => extractReturningRows<ReferralJoinedRow>(await runner.query(sql, [gymId, branchId, id]))[0] ?? null);
  }

  /** Resolves an authoritative referrer member inside caller branch by UUID or member_code (read-only join). */
  async findReferrerMember(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    referrerIdentifier: string,
  ): Promise<ReferrerMemberLookup | null> {
    const byUuid = REFERRAL_PATTERNS.UUID.test(referrerIdentifier);
    const predicate = byUuid ? 'm."id" = $3::uuid' : 'm."member_code" = $3';
    const rows: Array<{
      id: string;
      full_name: string;
      member_code: string;
      phone: string | null;
      status: string;
      is_blacklisted?: boolean;
    }> = await manager.query(
      `SELECT m."id", m."full_name", m."member_code", m."phone", m."status"::text AS "status",
              (m."status" = 'BLACKLISTED' OR EXISTS (
                SELECT 1 FROM "member_blacklist_entries" b
                WHERE b."gym_id" = $1::uuid AND b."member_id" = m."id"
                  AND b."is_active" = true AND b."deleted_at" IS NULL
                  AND (b."scope" = 'GLOBAL' OR b."branch_id" = $2::uuid OR b."assigned_branch_ids" @> jsonb_build_array($2::text))
              )) AS "is_blacklisted"
       FROM "members" m
       WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND ${predicate} AND m."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, branchId, referrerIdentifier],
    );
    const row = rows[0];
    if (!row) return null;
    return {
      id: row.id,
      fullName: row.full_name,
      memberCode: row.member_code,
      phone: row.phone,
      status: row.status,
      isBlacklisted: Boolean(row.is_blacklisted),
    };
  }

  /** Checks whether a member ID is blacklisted globally or for the caller branch (including soft-deleted banned members). */
  async isMemberBlacklistedInBranch(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    memberId: string,
  ): Promise<boolean> {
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

  /** Checks whether a referee phone matches any blacklisted member globally or for the caller branch. */
  async isPhoneBlacklistedInBranch(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    phone: string,
  ): Promise<boolean> {
    const digits = phone.replace(/\D/g, '');
    const last10 = digits.length >= 10 ? digits.slice(-10) : null;
    const rows: Array<{ blocked: boolean }> = await manager.query(
      `SELECT EXISTS(
         SELECT 1 FROM "members" m
         WHERE m."gym_id" = $1::uuid
           AND (
             ($3::text IS NOT NULL AND RIGHT(REGEXP_REPLACE(m."phone", '\\D', '', 'g'), 10) = $3::text)
             OR m."phone" = $4::text
           )
           AND (m."status" = 'BLACKLISTED' OR EXISTS (
             SELECT 1 FROM "member_blacklist_entries" b
             WHERE b."gym_id" = $1::uuid AND b."member_id" = m."id"
               AND b."is_active" = true AND b."deleted_at" IS NULL
               AND (b."scope" = 'GLOBAL' OR b."branch_id" = $2::uuid OR b."assigned_branch_ids" @> jsonb_build_array($2::text))
           ))
       ) AS "blocked"`,
      [gymId, branchId, last10, phone],
    );
    return rows[0]?.blocked === true;
  }

  /** Verifies an optional referral_source UUID exists in caller gym scope (read-only). */
  async doesReferralSourceExist(
    manager: EntityManager,
    gymId: string,
    sourceId: string,
  ): Promise<boolean> {
    const rows: Array<{ exists: boolean }> = await manager.query(
      `SELECT EXISTS(
         SELECT 1 FROM "referral_sources"
         WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "deleted_at" IS NULL
       ) AS "exists"`,
      [gymId, sourceId],
    );
    return rows[0]?.exists === true;
  }
}
