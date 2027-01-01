// RESPONSIBILITY: Read-only TENANT_DB repository for membership growth analytics and branch references (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { MEM_GROWTH_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-constants/admin-sales-membership-growth-report.constants';

import type {
  MemGrowthBranchRefView,
  MemGrowthDateWindow,
  MemGrowthRawRow,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-types/admin-sales-membership-growth-report.types';

/** Read-only repository computing new members, repeat renewals, exits, and active members per branch. */
@Injectable()
export class AdminSalesMembershipGrowthReportReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    return this.run(async (q) => {
      const row = extractReturningRows<{ business_timezone: string }>(
        await q(`SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`, [gymId]),
      )[0];
      return row?.business_timezone?.trim() || MEM_GROWTH_DEFAULTS.TIMEZONE;
    });
  }

  async existsBranch(gymId: string, branchId: string): Promise<boolean> {
    return this.run(async (q) => {
      return extractReturningRows<{ ok: number }>(
        await q(`SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`, [gymId, branchId]),
      ).length > 0;
    });
  }

  async listBranchReferences(gymId: string): Promise<MemGrowthBranchRefView[]> {
    return this.run(async (q) => {
      return extractReturningRows<MemGrowthBranchRefView>(
        await q(`SELECT "id", "name", "code" FROM "branches" WHERE "gym_id" = $1::uuid AND "is_active" = true AND "deleted_at" IS NULL ORDER BY "name" ASC`, [gymId]),
      );
    });
  }

  async fetchGrowthByBranch(gymId: string, w: MemGrowthDateWindow, branchId?: string): Promise<MemGrowthRawRow[]> {
    return this.run(async (q) => {
      const rows = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT
             b."id" AS "gym_id",
             b."name" AS "gym_name",
             (SELECT COUNT(*)::int FROM "members" m
               WHERE m."gym_id" = $1::uuid AND m."branch_id" = b."id" AND m."deleted_at" IS NULL
                 AND (m."created_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date) AS "new_members",
             (SELECT COUNT(*)::int FROM "member_subscriptions" ms
               WHERE ms."gym_id" = $1::uuid AND ms."branch_id" = b."id" AND ms."deleted_at" IS NULL
                 AND ms."status" <> 'CANCELLED'::"member_subs_status_enum"
                 AND ms."start_date" BETWEEN $3::date AND $4::date
                 AND EXISTS (
                   SELECT 1 FROM "member_subscriptions" prev
                   WHERE prev."gym_id" = $1::uuid AND prev."member_id" = ms."member_id"
                     AND prev."id" <> ms."id" AND prev."deleted_at" IS NULL
                     AND prev."status" <> 'CANCELLED'::"member_subs_status_enum"
                     AND (prev."start_date" < ms."start_date" OR (prev."start_date" = ms."start_date" AND prev."created_at" < ms."created_at"))
                 )) AS "renewals",
             (SELECT COUNT(*)::int FROM "member_subscriptions" ms
               WHERE ms."gym_id" = $1::uuid AND ms."branch_id" = b."id" AND ms."deleted_at" IS NULL
                 AND ms."status" = 'CANCELLED'::"member_subs_status_enum"
                 AND (ms."updated_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date) AS "exits",
             (SELECT COUNT(*)::int FROM "members" m
               WHERE m."gym_id" = $1::uuid AND m."branch_id" = b."id" AND m."deleted_at" IS NULL
                 AND m."status" = 'ACTIVE'::"members_status_enum") AS "active_members"
           FROM "branches" b
           WHERE b."gym_id" = $1::uuid AND ($2::uuid IS NULL OR b."id" = $2::uuid) AND b."deleted_at" IS NULL
           ORDER BY b."name" ASC, b."id" ASC`,
          [gymId, branchId ?? null, w.from, w.to, w.timezone],
        ),
      );
      return rows.map((r) => ({
        gymId: String(r['gym_id'] ?? ''),
        gymName: String(r['gym_name'] ?? ''),
        newMembers: Number(r['new_members'] ?? 0),
        renewals: Number(r['renewals'] ?? 0),
        exits: Number(r['exits'] ?? 0),
        activeMembers: Number(r['active_members'] ?? 0),
      }));
    });
  }

  private async run<T>(fn: (q: (sql: string, params: unknown[]) => Promise<unknown>) => Promise<T>): Promise<T> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      return await fn((sql, params) => runner.query(sql, params));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
