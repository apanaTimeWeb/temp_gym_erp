// RESPONSIBILITY: Parameterized read repository enforcing strict per-user isolation and soft-delete filtering (Rules 29, 80, 92, 94, 111).
// FLOW: QueryService -> MasterDataSourceProvider -> MASTER_DB.platform_notifications (user_id scoped).

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { NOTIFICATION_SELECT_COLUMNS_SQL } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-repositories/superadmin-notifications-audit.utils';

import type { SuperadminNotificationsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-dto/superadmin-notifications-list-query.dto';
import type { RawPlatformNotificationRow } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';

interface CountRow {
  total: string;
}

/** Read-only repository powering GET /superadmin/messaging/notifications scoped to authenticated actor. */
@Injectable()
export class SuperadminNotificationsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /**
   * Lists paginated, non-deleted notifications owned strictly by actorId.
   * @param actorId - Authenticated Superadmin user UUID.
   * @param query - Validated pagination and optional type/unreadOnly filters.
   * @returns Matching raw notification rows and exact total row count.
   */
  async listForUser(
    actorId: string,
    query: SuperadminNotificationsListQueryDto,
  ): Promise<{ rows: RawPlatformNotificationRow[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const conditions: string[] = ['"user_id" = $1', '"deleted_at" IS NULL'];
    const params: unknown[] = [actorId];

    if (query.type) {
      params.push(query.type);
      conditions.push(`"type" = $${params.length}::"plat_notif_type_enum"`);
    }
    if (query.unreadOnly === true) {
      conditions.push('"read_at" IS NULL');
    }

    const whereSql = conditions.join(' AND ');
    const countRaw: unknown = await ds.query(
      `SELECT COUNT(*)::text AS "total" FROM "platform_notifications" WHERE ${whereSql}`,
      params,
    );
    const total = Number(extractReturningRows<CountRow>(countRaw)[0]?.total ?? '0');

    const offset = (query.page - 1) * query.limit;
    const listParams = [...params, query.limit, offset];
    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;

    const rowsRaw: unknown = await ds.query(
      `SELECT ${NOTIFICATION_SELECT_COLUMNS_SQL}
         FROM "platform_notifications"
        WHERE ${whereSql}
        ORDER BY "created_at" DESC, "id" DESC
        LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      listParams,
    );
    return { rows: extractReturningRows<RawPlatformNotificationRow>(rowsRaw), total };
  }
}
