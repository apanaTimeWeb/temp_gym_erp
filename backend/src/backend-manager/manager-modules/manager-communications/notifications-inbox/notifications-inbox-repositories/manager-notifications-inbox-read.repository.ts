// RESPONSIBILITY: Scoped read-only SQL queries on TENANT_DB.notifications and tenant_settings (Rules 0G, 21, 39A, 56, 71).
// FLOW: QueryService -> ReadRepo -> TenantDataSourceManager -> TENANT_DB (strict gym_id + branch_id/null + recipient_user_id).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { NOTIFS_INBOX_DEFAULTS } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';
import { priorityToSeverity } from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-domain/manager-notifications-inbox.domain';

import type {
  NotifInboxDbRow,
  NotifInboxFilterParams,
  NotifInboxKpiDbRow,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';

/** Read-only repository enforcing strict recipient + branch/gym isolation on every query. */
@Injectable()
export class ManagerNotifsInboxReadRepository {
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

  /** Fetches filtered and paginated inbox notifications owned by the authenticated recipient. */
  async findNotifications(
    params: NotifInboxFilterParams,
  ): Promise<{ rows: NotifInboxDbRow[]; total: number }> {
    // CONTRACT_MISSING: table has no `type` column; only SYSTEM matches stored rows honestly.
    if (params.type && params.type !== NOTIFS_INBOX_DEFAULTS.DEFAULT_TYPE) {
      return { rows: [], total: 0 };
    }

    const values: unknown[] = [params.gymId, params.branchId, params.recipientUserId];
    const predicates: string[] = [
      `n."gym_id" = $1::uuid`,
      `(n."branch_id" = $2::uuid OR n."branch_id" IS NULL)`,
      `n."recipient_user_id" = $3::uuid`,
      `n."deleted_at" IS NULL`,
    ];

    if (params.search) {
      const escaped = params.search.replace(/[\\%_]/g, '\\$&');
      values.push(`%${escaped}%`);
      predicates.push(`(n."title" ILIKE $${values.length} ESCAPE '\\' OR n."body" ILIKE $${values.length} ESCAPE '\\')`);
    }
    if (params.priority) {
      values.push(priorityToSeverity(params.priority));
      predicates.push(`n."severity" = $${values.length}`);
    }
    if (params.status === 'UNREAD') predicates.push(`n."read_at" IS NULL`);
    if (params.status === 'READ') predicates.push(`n."read_at" IS NOT NULL`);

    const whereClause = predicates.join(' AND ');
    return this.withRunner(async (q) => {
      const countRows = extractReturningRows<{ total?: number | string }>(
        await q(`SELECT COUNT(*)::int AS "total" FROM "notifications" n WHERE ${whereClause}`, values),
      );
      const total = Number(countRows[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const offset = (params.page - 1) * params.limit;
      const pageValues = [...values, params.limit, offset];
      const rows = extractReturningRows<NotifInboxDbRow>(
        await q(
          `SELECT n."id", n."title", n."body", n."severity", n."created_at", n."read_at"
           FROM "notifications" n
           WHERE ${whereClause}
           ORDER BY n."created_at" DESC, n."id" DESC
           LIMIT $${pageValues.length - 1}::int OFFSET $${pageValues.length}::int`,
          pageValues,
        ),
      );
      return { rows, total };
    });
  }

  /** Aggregates authoritative inbox KPIs scoped to (gymId, branchId/null, recipientUserId) and tenant local date. */
  async aggregateKpis(
    gymId: string,
    branchId: string,
    recipientUserId: string,
    todayDate: string,
    ianaTimezone: string,
  ): Promise<NotifInboxKpiDbRow | undefined> {
    return this.withRunner(async (q) => {
      const rows = extractReturningRows<NotifInboxKpiDbRow>(
        await q(
          `SELECT
             COUNT(*)::int AS "total",
             COUNT(*) FILTER (WHERE n."read_at" IS NULL)::int AS "unread",
             COUNT(*) FILTER (WHERE n."severity" = 'CRITICAL')::int AS "high_priority",
             COUNT(*) FILTER (WHERE to_char(n."created_at" AT TIME ZONE $4, 'YYYY-MM-DD') = $5)::int AS "today_count"
           FROM "notifications" n
           WHERE n."gym_id" = $1::uuid
             AND (n."branch_id" = $2::uuid OR n."branch_id" IS NULL)
             AND n."recipient_user_id" = $3::uuid
             AND n."deleted_at" IS NULL`,
          [gymId, branchId, recipientUserId, ianaTimezone, todayDate],
        ),
      );
      return rows[0];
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
      return tz && tz.trim().length > 0 ? tz.trim() : NOTIFS_INBOX_DEFAULTS.TIMEZONE;
    });
  }
}
