// RESPONSIBILITY: Read-only SQL repository for platform messages and PII-free active tenant picker (Rules 39A, 80, 92, 94).
// FLOW: QueryService -> SuperadminMessagingReadRepository -> MASTER_DB.platform_messages & platform_gyms read.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { SUPERADMIN_MESSAGES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.constants';
import {
  escapeLikePattern,
  parseDateFilterBound,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-domain/superadmin-messaging-center.domain';
import { MESSAGE_SELECT_WITH_TENANT_SQL } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-repositories/superadmin-messaging-center-audit.utils';

import type { SuperadminMessagesListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-dto/superadmin-messages-list-query.dto';
import type {
  RawMessagingTenantRow,
  RawPlatformMessageRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-types/superadmin-messaging-center.types';

/** Read-only CQRS repository powering GET routes in communication-messaging-center. */
@Injectable()
export class SuperadminMessagingReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /**
   * Lists non-deleted tenant messages with search, channel, date bounds, and pagination total.
   * @param query - Validated pagination and filter DTO.
   * @returns Matching message rows and total count before pagination.
   * @throws SuperadminMessageInvalidPayloadException if startDate or endDate is malformed.
   */
  async listMessages(
    query: SuperadminMessagesListQueryDto,
  ): Promise<{ rows: RawPlatformMessageRow[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const conditions: string[] = ['m."deleted_at" IS NULL'];
    const params: unknown[] = [];

    if (query.search) {
      params.push(`%${escapeLikePattern(query.search)}%`);
      const idx = params.length;
      conditions.push(
        `(COALESCE(g."gym_name", '') ILIKE $${idx} ESCAPE '\\' OR m."subject" ILIKE $${idx} ESCAPE '\\' OR m."body" ILIKE $${idx} ESCAPE '\\')`,
      );
    }
    if (query.channel) {
      params.push(query.channel);
      conditions.push(`m."channel" = $${params.length}::"plat_msg_channel_enum"`);
    }
    const start = parseDateFilterBound(query.startDate, false);
    if (start) {
      params.push(start);
      conditions.push(
        `COALESCE(m."sent_at", m."scheduled_at", m."created_at") >= $${params.length}`,
      );
    }
    const end = parseDateFilterBound(query.endDate, true);
    if (end) {
      params.push(end);
      conditions.push(
        `COALESCE(m."sent_at", m."scheduled_at", m."created_at") <= $${params.length}`,
      );
    }

    const whereSql = `WHERE ${conditions.join(' AND ')}`;
    const countRaw: unknown = await ds.query(
      `SELECT COUNT(*)::integer AS "total"
       FROM "platform_messages" m
       LEFT JOIN "platform_gyms" g ON g."id" = m."gym_id"
       ${whereSql}`,
      params,
    );
    const total = Number(extractReturningRows<{ total: number | string }>(countRaw)[0]?.total ?? 0);

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rowsRaw: unknown = await ds.query(
      `${MESSAGE_SELECT_WITH_TENANT_SQL} ${whereSql} ORDER BY m."created_at" DESC, m."id" ASC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, query.limit, (query.page - 1) * query.limit],
    );
    return { rows: extractReturningRows<RawPlatformMessageRow>(rowsRaw), total };
  }

  /**
   * Lists bounded PII-free active gyms for the compose recipient dropdown.
   * @returns Active gym id, name, and plan tier rows.
   */
  async listTenants(): Promise<RawMessagingTenantRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "gym_name", "plan_label"
       FROM "platform_gyms"
       WHERE "deleted_at" IS NULL AND "access_status" = 'ACTIVE'
       ORDER BY "gym_name" ASC, "id" ASC
       LIMIT $1`,
      [SUPERADMIN_MESSAGES_LIMITS.MAX_TENANTS_LIST],
    );
    return extractReturningRows<RawMessagingTenantRow>(raw);
  }
}
