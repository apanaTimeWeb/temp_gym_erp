// RESPONSIBILITY: Parameterized read-only TENANT_DB queries for campaign templates, branch guard, and live audience counts (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { CAMPAIGNS_LIMITS } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';

import type {
  RawAudienceCountsRow,
  RawCampaignTemplateRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-types/admin-communication-whatsapp-campaigns.types';

/** Read repository for `campaign_templates`, branch ownership, and live audience counts. */
@Injectable()
export class AdminCommCampaignsReadRepository {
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

  async existsActiveBranch(gymId: string, branchId: string): Promise<boolean> {
    const sql = `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<{ ok: number }>(await q(sql, [gymId, branchId])).length > 0);
  }

  async listActiveTemplates(gymId: string): Promise<RawCampaignTemplateRow[]> {
    const sql = `
      SELECT "id", "title", "body", "template_type", "branch_id", "sort_order"
      FROM "campaign_templates"
      WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL
      ORDER BY "sort_order" ASC, "template_type" ASC, "title" ASC`;
    return this.withRunner(async (q) => extractReturningRows<RawCampaignTemplateRow>(await q(sql, [gymId])));
  }

  /** Computes real audience sizes strictly scoped to caller `gym_id`. */
  async countAudiences(gymId: string): Promise<RawAudienceCountsRow | undefined> {
    const sql = `
      SELECT
        COUNT(*) FILTER (WHERE m."cached_due_minor" > 0)::int AS "pending_fees",
        COUNT(*) FILTER (WHERE EXISTS (
          SELECT 1 FROM "member_subscriptions" ms
          WHERE ms."gym_id" = m."gym_id" AND ms."member_id" = m."id"
            AND ms."deleted_at" IS NULL AND ms."status" = 'ACTIVE'
            AND ms."end_date" BETWEEN CURRENT_DATE AND (CURRENT_DATE + $2::int)
        ))::int AS "expiring_soon",
        COUNT(*)::int AS "all_active"
      FROM "members" m
      WHERE m."gym_id" = $1::uuid AND m."status" = 'ACTIVE' AND m."deleted_at" IS NULL`;
    return this.withRunner(async (q) => extractReturningRows<RawAudienceCountsRow>(await q(sql, [gymId, CAMPAIGNS_LIMITS.EXPIRING_DAYS_WINDOW]))[0]);
  }
}
