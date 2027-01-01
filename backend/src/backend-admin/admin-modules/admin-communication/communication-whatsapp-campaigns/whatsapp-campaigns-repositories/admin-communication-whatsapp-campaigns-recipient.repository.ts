// RESPONSIBILITY: Parameterized read-only TENANT_DB recipient segment resolver scoped to gym_id (+ optional branch_id) (Rules 7, 39B, 70).
// FLOW: QueryService -> RecipientRepository -> TENANT_DB (statement_timeout enforced & reset; zero N+1).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import {
  CAMPAIGNS_LIMITS,
  CampaignAudienceCode,
} from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-constants/admin-communication-whatsapp-campaigns.constants';

import type { RawCampaignRecipientRow } from '@/backend-admin/admin-modules/admin-communication/communication-whatsapp-campaigns/whatsapp-campaigns-types/admin-communication-whatsapp-campaigns.types';

export interface RecipientsQueryFilter {
  readonly gymId: string;
  readonly audienceId: CampaignAudienceCode;
  readonly branchId?: string;
  readonly page: number;
  readonly limit: number;
}

/** Read repository resolving paginated campaign recipients across real `members` & `member_subscriptions`. */
@Injectable()
export class AdminCommCampaignsRecipientRepository {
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

  async findRecipients(filter: RecipientsQueryFilter): Promise<{ rows: RawCampaignRecipientRow[]; total: number }> {
    const params: unknown[] = [filter.gymId];
    const where = ['m."gym_id" = $1::uuid', `m."status" = 'ACTIVE'`, 'm."deleted_at" IS NULL'];
    if (filter.branchId) { params.push(filter.branchId); where.push(`m."branch_id" = $${params.length}::uuid`); }
    if (filter.audienceId === CampaignAudienceCode.PENDING_FEES) {
      where.push('m."cached_due_minor" > 0');
    } else if (filter.audienceId === CampaignAudienceCode.EXPIRING_SOON) {
      params.push(CAMPAIGNS_LIMITS.EXPIRING_DAYS_WINDOW);
      where.push(`EXISTS (
        SELECT 1 FROM "member_subscriptions" ms
        WHERE ms."gym_id" = m."gym_id" AND ms."member_id" = m."id"
          AND ms."deleted_at" IS NULL AND ms."status" = 'ACTIVE'
          AND ms."end_date" BETWEEN CURRENT_DATE AND (CURRENT_DATE + $${params.length}::int)
      )`);
    }
    const whereSql = where.join(' AND ');

    return this.withRunner(async (q) => {
      const countSql = `SELECT COUNT(*)::int AS "total" FROM "members" m WHERE ${whereSql}`;
      const total = Number(extractReturningRows<{ total: number }>(await q(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const lp = [...params, filter.limit, (filter.page - 1) * filter.limit];
      const sql = `
        SELECT m."id", m."full_name", m."phone", COALESCE(b."name", 'Main Branch') AS "branch_name"
        FROM "members" m
        LEFT JOIN "branches" b ON b."id" = m."branch_id" AND b."gym_id" = m."gym_id" AND b."deleted_at" IS NULL
        WHERE ${whereSql}
        ORDER BY m."full_name" ASC, m."id" ASC
        LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawCampaignRecipientRow>(await q(sql, lp)), total };
    });
  }
}
