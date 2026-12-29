// RESPONSIBILITY: Scoped PostgreSQL read queries for churned members, KPIs, tenant timezone, and outreach lookup (Rules 0G, 7, 21, 56, 71).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TenantDataSourceManager -> TENANT_DB (parameterized SQL only).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { WIN_BACK_CAMPAIGN_LABELS } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';
import { WinBackOutreachEntity } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-repositories/win-back-outreach.entity';

import type {
  ChurnedMemberDbRow,
  ChurnedMembersFilterParams,
  WinBackMemberLookupRow,
} from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-types/manager-communications-churn-recovery.types';
import type { EntityManager } from 'typeorm';

const CHURN_CTE_SQL = `
  WITH latest_sub AS (
    SELECT DISTINCT ON (s."member_id")
      s."member_id", s."plan_id", s."end_date", s."status" AS "sub_status", s."updated_at" AS "sub_updated_at"
    FROM "member_subscriptions" s
    WHERE s."gym_id" = $1::uuid AND s."branch_id" = $2::uuid AND s."deleted_at" IS NULL
    ORDER BY s."member_id", s."end_date" DESC, s."updated_at" DESC
  ),
  last_outreach AS (
    SELECT o."member_id", MAX(o."sent_at") AS "last_contacted_at"
    FROM "win_back_outreach" o
    WHERE o."gym_id" = $1::uuid AND o."branch_id" = $2::uuid AND o."deleted_at" IS NULL
    GROUP BY o."member_id"
  ),
  churn_candidates AS (
    SELECT
      m."id" AS "member_id",
      m."full_name" AS "name",
      m."phone" AS "phone",
      COALESCE(m."email", '') AS "email",
      COALESCE(p."name", 'UNSPECIFIED') AS "plan",
      COALESCE(ls."end_date", m."joined_date", m."updated_at"::date)::text AS "exit_date",
      (m."status" = 'ACTIVE' AND ls."sub_status" = 'ACTIVE') AS "recovered",
      'unknown'::text AS "reason",
      lo."last_contacted_at" AS "last_contacted_at",
      GREATEST(0, COALESCE(m."cached_paid_minor", 0))::int AS "lifetime_value_minor",
      m."currency" AS "currency"
    FROM "members" m
    LEFT JOIN latest_sub ls ON ls."member_id" = m."id"
    LEFT JOIN "membership_plans" p
      ON p."id" = ls."plan_id" AND p."gym_id" = $1::uuid AND p."deleted_at" IS NULL
    LEFT JOIN last_outreach lo ON lo."member_id" = m."id"
    WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL
      AND (
        m."status" IN ('EXPIRED', 'INACTIVE')
        OR ls."sub_status" IN ('EXPIRED', 'CANCELLED')
        OR (
          m."status" = 'ACTIVE'
          AND lo."last_contacted_at" IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM "member_subscriptions" past
            WHERE past."member_id" = m."id" AND past."gym_id" = $1::uuid
              AND past."branch_id" = $2::uuid AND past."deleted_at" IS NULL
              AND past."status" IN ('EXPIRED', 'CANCELLED')
          )
        )
      )
  )
`;

/** Read-only repository executing strictly tenant- and branch-scoped churn-recovery queries. */
@Injectable()
export class ManagerCommChurnRecoveryReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  private async getManager(txManager?: EntityManager): Promise<EntityManager> {
    if (txManager) return txManager;
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    return ds.manager;
  }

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

  /** Fetches paginated churned members matching optional search and reason filters. */
  async findChurnedMembers(
    params: ChurnedMembersFilterParams,
  ): Promise<{ rows: ChurnedMemberDbRow[]; total: number }> {
    const values: unknown[] = [params.gymId, params.branchId];
    const predicates: string[] = [];

    if (params.search) {
      const escaped = params.search.replace(/[\\%_]/g, '\\$&');
      values.push(`%${escaped}%`);
      predicates.push(`c."name" ILIKE $${values.length} ESCAPE '\\'`);
    }
    if (params.reason) {
      values.push(params.reason);
      predicates.push(`c."reason" = $${values.length}`);
    }

    const whereClause = predicates.length > 0 ? `WHERE ${predicates.join(' AND ')}` : '';
    return this.withRunner(async (q) => {
      const countRows = extractReturningRows<{ total?: number | string }>(
        await q(`${CHURN_CTE_SQL} SELECT COUNT(*)::int AS "total" FROM churn_candidates c ${whereClause}`, values),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const offset = (params.page - 1) * params.limit;
      const pageValues = [...values, params.limit, offset];
      const rows = extractReturningRows<ChurnedMemberDbRow>(
        await q(
          `${CHURN_CTE_SQL}
           SELECT c.* FROM churn_candidates c ${whereClause}
           ORDER BY c."exit_date" DESC, c."member_id" ASC
           LIMIT $${pageValues.length - 1}::int OFFSET $${pageValues.length}::int`,
          pageValues,
        ),
      );
      return { rows, total };
    });
  }

  /** Fetches all churned-member summary rows strictly inside (gymId, branchId) for exact KPI computation. */
  async findAllForKpis(gymId: string, branchId: string): Promise<ChurnedMemberDbRow[]> {
    return this.withRunner(async (q) =>
      extractReturningRows<ChurnedMemberDbRow>(
        await q(`${CHURN_CTE_SQL} SELECT c.* FROM churn_candidates c`, [gymId, branchId]),
      ),
    );
  }

  /** Looks up the authoritative member row inside (gymId, branchId) for win-back validation inside TX. */
  async findMemberForWinBack(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    memberId: string,
  ): Promise<WinBackMemberLookupRow | null> {
    const rows: unknown = await manager.query(
      `SELECT m."id", m."full_name", m."phone", m."email", m."status"
       FROM "members" m
       WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid
         AND m."id" = $3::uuid AND m."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, branchId, memberId],
    );
    const list = rows as WinBackMemberLookupRow[];
    return list[0] ?? null;
  }

  /** Fetches persisted win_back_outreach row strictly scoped to (gymId, branchId, id). */
  async findOutreachById(
    gymId: string,
    branchId: string,
    id: string,
    txManager?: EntityManager,
  ): Promise<WinBackOutreachEntity | null> {
    const manager = await this.getManager(txManager);
    return manager.getRepository(WinBackOutreachEntity).findOne({
      where: { id, gymId, branchId },
    });
  }

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback (Rule 71). */
  async findTenantTimezone(gymId: string): Promise<string> {
    return this.withRunner(async (q) => {
      const rows = extractReturningRows<{ business_timezone?: string }>(
        await q(
          `SELECT ts."business_timezone"
           FROM "tenant_settings" ts
           WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL
           ORDER BY ts."updated_at" DESC
           LIMIT 1`,
          [gymId],
        ),
      );
      const tz = rows[0]?.business_timezone;
      return tz && tz.trim().length > 0 ? tz.trim() : WIN_BACK_CAMPAIGN_LABELS.DEFAULT_TIMEZONE;
    });
  }
}
