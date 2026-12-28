// RESPONSIBILITY: Authorized read-only PostgreSQL queries against TENANT_DB.manager_campaigns and tenant_settings (Rules 0G, 21, 39A, 56, 71).
// FLOW: QueryService -> ReadRepo -> TenantDataSourceManager -> TENANT_DB (zero writes, parameterized SQL only).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { HISTORY_DEFAULTS } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-constants/manager-communications-history.constants';
import { toDbChannelFilter } from '@/backend-manager/manager-modules/manager-communications/communications-history/history-domain/manager-communications-history.domain';

import type {
  HistoryCampaignDbRow,
  HistoryCampaignsFilterParams,
  HistoryKpiDbRow,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';

/** Read-only repository strictly scoped to verified JWT (gymId, branchId). */
@Injectable()
export class ManagerCommHistoryReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Fetches filtered and paginated campaign history rows from TENANT_DB.manager_campaigns. */
  async findCampaigns(
    params: HistoryCampaignsFilterParams,
  ): Promise<{ rows: HistoryCampaignDbRow[]; total: number }> {
    const values: unknown[] = [params.gymId, params.branchId];
    const predicates: string[] = [
      `c."gym_id" = $1::uuid`,
      `c."branch_id" = $2::uuid`,
      `c."deleted_at" IS NULL`,
    ];

    if (params.search) {
      values.push(`%${params.search}%`);
      predicates.push(`c."title" ILIKE $${values.length}`);
    }
    if (params.channel) {
      const dbChannel = toDbChannelFilter(params.channel);
      if (dbChannel === null) return { rows: [], total: 0 };
      values.push(dbChannel);
      predicates.push(`c."channel" = $${values.length}::"mgr_camp_channel_enum"`);
    }

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const whereClause = predicates.join(' AND ');
    const countRows: unknown = await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "manager_campaigns" c WHERE ${whereClause}`,
      values,
    );
    const total = Number((countRows as Array<{ total?: number | string }>)[0]?.total ?? 0);
    if (total === 0) return { rows: [], total: 0 };

    const offset = (params.page - 1) * params.limit;
    const pageValues = [...values, params.limit, offset];
    const rows: unknown = await ds.manager.query(
      `SELECT
         c."id",
         c."title",
         c."channel"::text AS "channel",
         c."segment"::text AS "segment",
         c."segment_label",
         c."subject",
         c."message",
         c."status"::text AS "status",
         c."recipient_count",
         c."sent_count",
         c."delivered_count",
         c."failed_count",
         c."sent_by_name",
         c."sent_at",
         c."scheduled_at"
       FROM "manager_campaigns" c
       WHERE ${whereClause}
       ORDER BY c."sent_at" DESC, c."id" DESC
       LIMIT $${pageValues.length - 1}::int OFFSET $${pageValues.length}::int`,
      pageValues,
    );
    return { rows: rows as HistoryCampaignDbRow[], total };
  }

  /** Aggregates authoritative communication KPIs strictly scoped to (gymId, branchId) and tenant local month (Rule 71). */
  async aggregateKpis(
    gymId: string,
    branchId: string,
    monthPrefix: string,
    ianaTimezone: string,
  ): Promise<HistoryKpiDbRow | undefined> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows: unknown = await ds.manager.query(
      `SELECT
         COALESCE(SUM(c."sent_count"), 0)::int AS "total_sent",
         COALESCE(SUM(c."sent_count") FILTER (WHERE c."channel" = 'WHATSAPP'::"mgr_camp_channel_enum"), 0)::int AS "whatsapp_sent",
         COALESCE(SUM(c."sent_count") FILTER (WHERE c."channel" = 'EMAIL'::"mgr_camp_channel_enum"), 0)::int AS "email_sent",
         COUNT(*) FILTER (WHERE to_char(c."sent_at" AT TIME ZONE $3, 'YYYY-MM') = $4)::int AS "campaigns_this_month"
       FROM "manager_campaigns" c
       WHERE c."gym_id" = $1::uuid AND c."branch_id" = $2::uuid AND c."deleted_at" IS NULL`,
      [gymId, branchId, ianaTimezone, monthPrefix],
    );
    return (rows as HistoryKpiDbRow[])[0];
  }

  /** Reads tenant IANA business_timezone from tenant_settings with Asia/Kolkata fallback (Rule 71). */
  async findTenantTimezone(gymId: string): Promise<string> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows: unknown = await ds.manager.query(
      `SELECT ts."business_timezone"
       FROM "tenant_settings" ts
       WHERE ts."gym_id" = $1::uuid AND ts."deleted_at" IS NULL
       ORDER BY ts."updated_at" DESC
       LIMIT 1`,
      [gymId],
    );
    const tz = (rows as Array<{ business_timezone?: string }>)[0]?.business_timezone;
    return tz && tz.trim().length > 0 ? tz.trim() : HISTORY_DEFAULTS.TIMEZONE;
  }
}
