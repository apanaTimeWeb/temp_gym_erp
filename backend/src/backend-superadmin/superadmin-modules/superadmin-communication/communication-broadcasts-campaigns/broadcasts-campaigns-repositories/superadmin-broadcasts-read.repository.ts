// RESPONSIBILITY: Read-only SQL repository for platform broadcasts, PII-free tenant picker, and recipient counts (Rules 39A, 94).
// FLOW: QueryService -> SuperadminBroadcastsReadRepository -> MASTER_DB.platform_broadcasts & platform_gyms read.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { SUPERADMIN_BROADCASTS_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';
import { escapeLikePattern } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-domain/superadmin-broadcasts-campaigns.domain';
import {
  BROADCAST_SELECT_WITH_COUNTS_SQL,
  fetchBroadcastWithCounts,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-repositories/superadmin-broadcasts-audit.utils';

import type { SuperadminBroadcastsListQueryDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-dto/superadmin-broadcasts-list-query.dto';
import type {
  RawBroadcastRow,
  RawBroadcastTenantRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-types/superadmin-broadcasts-campaigns.types';

/** Read-only CQRS repository for platform broadcasts list, tenant picker, and recipient count. */
@Injectable()
export class SuperadminBroadcastsReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Lists active platform broadcasts with zero-fanout delivery counts and pagination total. */
  async listBroadcasts(
    query: SuperadminBroadcastsListQueryDto,
  ): Promise<{ rows: RawBroadcastRow[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const conditions: string[] = ['b."deleted_at" IS NULL'];
    const params: unknown[] = [];
    if (query.search) {
      params.push(`%${escapeLikePattern(query.search)}%`);
      const idx = params.length;
      conditions.push(
        `(b."title" ILIKE $${idx} ESCAPE '\\' OR b."body" ILIKE $${idx} ESCAPE '\\')`,
      );
    }
    const status = query.status ?? 'ALL';
    if (status === 'FAILED') {
      conditions.push(
        `(b."status" = 'FAILED' OR EXISTS (SELECT 1 FROM "platform_broadcast_deliveries" fd WHERE fd."broadcast_id" = b."id" AND fd."deleted_at" IS NULL AND fd."delivery_status" = 'FAILED'))`,
      );
    } else if (status === 'SCHEDULED') {
      conditions.push(`b."status" IN ('SCHEDULED', 'SENDING')`);
    } else if (status === 'SENT') {
      conditions.push(`b."status" = 'SENT'`);
    } else if (status === 'DRAFT') {
      conditions.push(`b."status" = 'DRAFT'`);
    }

    const whereSql = `WHERE ${conditions.join(' AND ')}`;
    const countRaw: unknown = await ds.query(
      `SELECT COUNT(*)::integer AS "total" FROM "platform_broadcasts" b ${whereSql}`,
      params,
    );
    const total = Number(extractReturningRows<{ total: number | string }>(countRaw)[0]?.total ?? 0);

    const limitIdx = params.length + 1;
    const offsetIdx = params.length + 2;
    const rowsRaw: unknown = await ds.query(
      `${BROADCAST_SELECT_WITH_COUNTS_SQL} ${whereSql} ORDER BY b."created_at" DESC, b."id" ASC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...params, query.limit, (query.page - 1) * query.limit],
    );
    return { rows: extractReturningRows<RawBroadcastRow>(rowsRaw), total };
  }

  /** Fetches one non-deleted broadcast row with aggregated delivery counts. */
  async findById(broadcastId: string): Promise<RawBroadcastRow | null> {
    const ds = await this.masterDb.getDataSource();
    return (await fetchBroadcastWithCounts(ds.manager, broadcastId)) ?? null;
  }

  /** Returns bounded PII-free list of active gyms for target selection (no ownerName/phone). */
  async listTenants(): Promise<RawBroadcastTenantRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "id", "gym_name", "plan_label"
       FROM "platform_gyms"
       WHERE "deleted_at" IS NULL AND "access_status" = 'ACTIVE'
       ORDER BY "gym_name" ASC, "id" ASC
       LIMIT $1`,
      [SUPERADMIN_BROADCASTS_LIMITS.MAX_TENANTS_LIST],
    );
    return extractReturningRows<RawBroadcastTenantRow>(raw);
  }

  /** Counts active non-deleted platform gyms eligible for unscoped broadcasts. */
  async countActiveRecipients(): Promise<number> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT COUNT(*)::integer AS "cnt"
       FROM "platform_gyms"
       WHERE "deleted_at" IS NULL AND "access_status" = 'ACTIVE'`,
    );
    return Number(extractReturningRows<{ cnt: number | string }>(raw)[0]?.cnt ?? 0);
  }
}
