// RESPONSIBILITY: Parameterized read-only TENANT_DB queries strictly scoped to (gym_id, recipient_user_id) (Rules 7, 39B, 70, 111).
// FLOW: QueryService/Orchestrator -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { RawNotificationRow } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-types/admin-communication-notifications-center.types';

export interface NotificationListFilter {
  readonly gymId: string;
  readonly recipientUserId: string;
  readonly read?: boolean;
  readonly branchId?: string;
  readonly page: number;
  readonly limit: number;
}

const NOTIF_SELECT = `
  SELECT n."id", n."title", n."body", n."severity", n."read_at", n."created_at",
         n."branch_id", b."name" AS "branch_name"
  FROM "notifications" n
  LEFT JOIN "branches" b ON b."id" = n."branch_id" AND b."gym_id" = n."gym_id" AND b."deleted_at" IS NULL`;

/** Read repository guaranteeing per-recipient + per-tenant inbox isolation. */
@Injectable()
export class AdminCommNotifsReadRepository {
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

  async findByIdForRecipient(gymId: string, recipientUserId: string, id: string): Promise<RawNotificationRow | null> {
    const sql = `${NOTIF_SELECT} WHERE n."gym_id" = $1::uuid AND n."recipient_user_id" = $2::uuid AND n."id" = $3::uuid AND n."deleted_at" IS NULL LIMIT 1`;
    return this.withRunner(async (q) => extractReturningRows<RawNotificationRow>(await q(sql, [gymId, recipientUserId, id]))[0] ?? null);
  }

  /** Lists notifications strictly owned by `(gymId, recipientUserId)` newest-first. */
  async findPaginated(filter: NotificationListFilter): Promise<{ rows: RawNotificationRow[]; total: number }> {
    const params: unknown[] = [filter.gymId, filter.recipientUserId];
    const where = ['n."gym_id" = $1::uuid', 'n."recipient_user_id" = $2::uuid', 'n."deleted_at" IS NULL'];
    if (filter.read === false) where.push('n."read_at" IS NULL');
    if (filter.read === true) where.push('n."read_at" IS NOT NULL');
    if (filter.branchId) { params.push(filter.branchId); where.push(`n."branch_id" = $${params.length}::uuid`); }
    const whereSql = where.join(' AND ');

    return this.withRunner(async (q) => {
      const countSql = `SELECT COUNT(*)::int AS "total" FROM "notifications" n WHERE ${whereSql}`;
      const total = Number(extractReturningRows<{ total: number }>(await q(countSql, params))[0]?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const lp = [...params, filter.limit, (filter.page - 1) * filter.limit];
      const sql = `${NOTIF_SELECT} WHERE ${whereSql} ORDER BY n."created_at" DESC, n."id" ASC LIMIT $${lp.length - 1}::int OFFSET $${lp.length}::int`;
      return { rows: extractReturningRows<RawNotificationRow>(await q(sql, lp)), total };
    });
  }
}
