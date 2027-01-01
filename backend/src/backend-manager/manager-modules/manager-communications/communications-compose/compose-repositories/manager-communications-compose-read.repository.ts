// RESPONSIBILITY: Scoped PostgreSQL read queries for campaign audience segments, authoritative counts, tenant timezone, and campaign lookup (Rules 0G, 7, 21, 56, 71).
// FLOW: QueryService/Orchestrator -> ReadRepo -> TenantDataSourceManager -> TENANT_DB (parameterized SQL only).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  COMPOSE_DEFAULTS,
  COMPOSE_LIMITS,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';
import { addDaysToCivilDate } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-domain/manager-communications-compose.domain';
import { ManagerCampaignEntity } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-repositories/manager-campaign.entity';

import type {
  ComposeSegmentWire,
  SegmentRecipientDbRow,
  SegmentRecipientsFilterParams,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';
import type { EntityManager } from 'typeorm';

const BASE_SEGMENT_CTE = `
  WITH latest_sub AS (
    SELECT DISTINCT ON (s."member_id")
      s."member_id", s."end_date", s."status" AS "sub_status", s."updated_at"
    FROM "member_subscriptions" s
    WHERE s."gym_id" = $1::uuid AND s."branch_id" = $2::uuid AND s."deleted_at" IS NULL
    ORDER BY s."member_id", s."end_date" DESC, s."updated_at" DESC
  )
`;

/** Builds strict parameterized segment WHERE predicates anchored to tenant local todayDate (Rule 71). */
function buildSegmentPredicate(
  segment: ComposeSegmentWire,
  todayDate: string,
  values: unknown[],
): string {
  if (segment === 'all_active') return `m."status" = 'ACTIVE'`;
  if (segment === 'expired') return `(m."status" = 'EXPIRED' OR ls."sub_status" = 'EXPIRED')`;
  if (segment === 'pending_payment') return `m."cached_due_minor" > 0`;
  const days =
    segment === 'expiring_7_days'
      ? COMPOSE_LIMITS.EXPIRING_7_DAYS_WINDOW
      : COMPOSE_LIMITS.EXPIRING_30_DAYS_WINDOW;
  const endDate = addDaysToCivilDate(todayDate, days);
  values.push(todayDate, endDate);
  const startIdx = values.length - 1;
  const endIdx = values.length;
  return `m."status" = 'ACTIVE' AND ls."sub_status" = 'ACTIVE' AND ls."end_date" BETWEEN $${startIdx}::date AND $${endIdx}::date`;
}

/** Read-only repository executing strictly tenant- and branch-scoped segment queries. */
@Injectable()
export class ManagerCommComposeReadRepository {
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

  /** Lists paginated recipients for the requested segment strictly inside (gymId, branchId). */
  async findSegmentRecipients(
    params: SegmentRecipientsFilterParams,
  ): Promise<{ rows: SegmentRecipientDbRow[]; total: number }> {
    if (params.segment === 'custom') return { rows: [], total: 0 };
    const values: unknown[] = [params.gymId, params.branchId];
    const predicate = buildSegmentPredicate(params.segment, params.todayDate, values);

    return this.withRunner(async (q) => {
      const countRows = extractReturningRows<{ total?: number | string }>(
        await q(
          `${BASE_SEGMENT_CTE}
           SELECT COUNT(*)::int AS "total"
           FROM "members" m
           LEFT JOIN latest_sub ls ON ls."member_id" = m."id"
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL AND ${predicate}`,
          values,
        ),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const offset = (params.page - 1) * params.limit;
      const pageValues = [...values, params.limit, offset];
      const rows = extractReturningRows<SegmentRecipientDbRow>(
        await q(
          `${BASE_SEGMENT_CTE}
           SELECT
             m."id" AS "member_id",
             m."full_name" AS "name",
             m."phone" AS "phone",
             COALESCE(m."email", '') AS "email",
             m."status"::text AS "status",
             COALESCE(ls."end_date"::text, '') AS "expiry_date",
             GREATEST(0, COALESCE(m."cached_due_minor", 0))::int AS "pending_amount_minor",
             m."currency" AS "currency"
           FROM "members" m
           LEFT JOIN latest_sub ls ON ls."member_id" = m."id"
           WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL AND ${predicate}
           ORDER BY m."full_name" ASC, m."id" ASC
           LIMIT $${pageValues.length - 1}::int OFFSET $${pageValues.length}::int`,
          pageValues,
        ),
      );
      return { rows, total };
    });
  }

  /** Computes authoritative DB recipient count for non-custom segments inside an active TX. */
  async countSegmentRecipients(
    manager: EntityManager,
    gymId: string,
    branchId: string,
    segment: ComposeSegmentWire,
    todayDate: string,
  ): Promise<number> {
    if (segment === 'custom') return 0;
    const values: unknown[] = [gymId, branchId];
    const predicate = buildSegmentPredicate(segment, todayDate, values);
    const rows: unknown = await manager.query(
      `${BASE_SEGMENT_CTE}
       SELECT COUNT(*)::int AS "total"
       FROM "members" m
       LEFT JOIN latest_sub ls ON ls."member_id" = m."id"
       WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL AND ${predicate}`,
      values,
    );
    return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
  }

  /** Counts total non-deleted members in caller (gymId, branchId) to bound custom recipientCount spoofing. */
  async countBranchMembers(
    manager: EntityManager,
    gymId: string,
    branchId: string,
  ): Promise<number> {
    const rows: unknown = await manager.query(
      `SELECT COUNT(*)::int AS "total"
       FROM "members" m
       WHERE m."gym_id" = $1::uuid AND m."branch_id" = $2::uuid AND m."deleted_at" IS NULL`,
      [gymId, branchId],
    );
    return Number((rows as Array<{ total?: number | string }>)[0]?.total ?? 0);
  }

  /** Fetches persisted manager_campaigns row strictly scoped to (gymId, branchId, id). */
  async findCampaignById(
    gymId: string,
    branchId: string,
    id: string,
    txManager?: EntityManager,
  ): Promise<ManagerCampaignEntity | null> {
    const manager = await this.getManager(txManager);
    return manager.getRepository(ManagerCampaignEntity).findOne({
      where: { id, gymId, branchId },
    });
  }

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback (Rule 71). */
  async findTenantTimezone(gymId: string, txManager?: EntityManager): Promise<string> {
    const sql = `SELECT ts."business_timezone"
       FROM "tenant_settings" ts
       WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL
       ORDER BY ts."updated_at" DESC
       LIMIT 1`;
    if (txManager) {
      const tz = extractReturningRows<{ business_timezone?: string }>(await txManager.query(sql, [gymId]))[0]?.business_timezone;
      return tz && tz.trim().length > 0 ? tz.trim() : COMPOSE_DEFAULTS.TIMEZONE;
    }
    return this.withRunner(async (q) => {
      const tz = extractReturningRows<{ business_timezone?: string }>(await q(sql, [gymId]))[0]?.business_timezone;
      return tz && tz.trim().length > 0 ? tz.trim() : COMPOSE_DEFAULTS.TIMEZONE;
    });
  }
}
