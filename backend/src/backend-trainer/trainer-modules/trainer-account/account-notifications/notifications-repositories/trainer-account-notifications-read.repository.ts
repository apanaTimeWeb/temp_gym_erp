// RESPONSIBILITY: Parameterized read-only SQL queries on TENANT_DB.notifications with strict recipient/tenant isolation (Rules 0G, 7, 21, 39A, 92).
// FLOW: QueryService -> ReadRepository -> TenantDataSourceManager -> TENANT_DB.notifications.

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { TRAINER_NOTIFICATIONS_DEFAULTS } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';

import type {
  RawTrainerNotificationRow,
  TrainerNotificationsFilterParams,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';

/** Escapes PostgreSQL LIKE/ILIKE wildcard characters so user search behaves literally (Rule 92). */
function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (match) => `\\${match}`);
}

/** Read-only repository enforcing strict gym_id + branch_id/null + recipient_user_id + deleted_at IS NULL isolation. */
@Injectable()
export class TrainerAccountNotificationsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Fetches filtered, paginated notifications owned strictly by the authenticated trainer. */
  async findNotifications(
    params: TrainerNotificationsFilterParams,
  ): Promise<{ rows: RawTrainerNotificationRow[]; total: number }> {
    // CONTRACT_MISSING: TENANT_DB.notifications has no `type` column; only ALL/SYSTEM match stored rows honestly.
    if (params.type !== 'ALL' && params.type !== TRAINER_NOTIFICATIONS_DEFAULTS.TYPE) {
      return { rows: [], total: 0 };
    }

    const values: unknown[] = [params.gymId, params.branchId, params.recipientUserId];
    const predicates: string[] = [
      `n."gym_id" = $1::uuid`,
      `($2::uuid IS NULL OR n."branch_id" = $2::uuid OR n."branch_id" IS NULL)`,
      `n."recipient_user_id" = $3::uuid`,
      `n."deleted_at" IS NULL`,
    ];

    if (params.filter === 'unread') {
      predicates.push(`n."read_at" IS NULL`);
    }
    if (params.search.length > 0) {
      values.push(`%${escapeLikePattern(params.search)}%`);
      const placeholder = `$${values.length}`;
      predicates.push(
        `(n."title" ILIKE ${placeholder} ESCAPE '\\' OR n."body" ILIKE ${placeholder} ESCAPE '\\')`,
      );
    }

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const whereClause = predicates.join(' AND ');
    const countRows: unknown = await ds.manager.query(
      `SELECT COUNT(*)::int AS "total" FROM "notifications" n WHERE ${whereClause}`,
      values,
    );
    const total = Number((countRows as Array<{ total?: number | string }>)[0]?.total ?? 0);
    if (total === 0) {
      return { rows: [], total: 0 };
    }

    const offset = (params.page - 1) * params.limit;
    const pageValues = [...values, params.limit, offset];
    const rows: unknown = await ds.manager.query(
      `SELECT n."id", n."title", n."body", n."severity", n."created_at", n."read_at"
       FROM "notifications" n
       WHERE ${whereClause}
       ORDER BY n."created_at" DESC, n."id" DESC
       LIMIT $${pageValues.length - 1}::int OFFSET $${pageValues.length}::int`,
      pageValues,
    );
    return { rows: rows as RawTrainerNotificationRow[], total };
  }
}
