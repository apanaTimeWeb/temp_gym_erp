// RESPONSIBILITY: Read-only TENANT_DB repository for paginated, expiry-classified sales memberships (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { SALES_MEMBERSHIPS_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-constants/admin-sales-memberships.constants';

import type {
  SalesMembershipRawRow,
  SalesMembershipsFilter,
  SalesMembershipsWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-types/admin-sales-memberships.types';

function filterClause(filter: SalesMembershipsFilter): string {
  if (filter === 'active') {
    return `AND ms."status" = 'ACTIVE'::"member_subs_status_enum" AND (ms."end_date" - $5::date) > ${SALES_MEMBERSHIPS_DEFAULTS.EXPIRING_WINDOW_DAYS}`;
  }
  if (filter === 'expiring_soon') {
    return `AND ms."status" = 'ACTIVE'::"member_subs_status_enum" AND (ms."end_date" - $5::date) BETWEEN 1 AND ${SALES_MEMBERSHIPS_DEFAULTS.EXPIRING_WINDOW_DAYS}`;
  }
  if (filter === 'expired') {
    return `AND (ms."status" = 'EXPIRED'::"member_subs_status_enum" OR (ms."status" = 'ACTIVE'::"member_subs_status_enum" AND (ms."end_date" - $5::date) <= 0))`;
  }
  return 'AND $5::date IS NOT NULL';
}

/** Read-only repository powering `GET /api/v1/admin/sales/all-memberships` list & KPI count queries. */
@Injectable()
export class AdminSalesMembershipsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    return this.run(async (q) => {
      const row = extractReturningRows<{ business_timezone: string }>(
        await q(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`,
          [gymId],
        ),
      )[0];
      return row?.business_timezone?.trim() || SALES_MEMBERSHIPS_DEFAULTS.TIMEZONE;
    });
  }

  async existsBranch(gymId: string, branchId: string): Promise<boolean> {
    return this.run(async (q) => {
      return (
        extractReturningRows<{ ok: number }>(
          await q(
            `SELECT 1 AS "ok" FROM "branches" WHERE "gym_id" = $1::uuid AND "id" = $2::uuid AND "is_active" = true AND "deleted_at" IS NULL LIMIT 1`,
            [gymId, branchId],
          ),
        ).length > 0
      );
    });
  }

  async fetchMembershipsPage(input: {
    gymId: string;
    window: SalesMembershipsWindow;
    filter: SalesMembershipsFilter;
    branchId?: string;
    ilikeSearch?: string;
    page: number;
    limit: number;
  }): Promise<{ rows: SalesMembershipRawRow[]; total: number }> {
    const offset = (input.page - 1) * input.limit;
    const extraFilter = filterClause(input.filter);
    const params = [
      input.gymId,
      input.branchId ?? null,
      input.window.startDate,
      input.window.endDate,
      input.window.todayInTz,
      input.window.timezone,
      input.ilikeSearch ?? null,
      input.limit,
      offset,
    ];
    const baseWhere = `
      ms."gym_id" = $1::uuid
      AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid)
      AND ms."deleted_at" IS NULL
      AND (ms."created_at" AT TIME ZONE $6)::date BETWEEN $3::date AND $4::date
      AND ($7::text IS NULL OR m."full_name" ILIKE $7 ESCAPE '\\' OR COALESCE(m."email", '') ILIKE $7 ESCAPE '\\' OR m."phone" ILIKE $7 ESCAPE '\\' OR mp."name" ILIKE $7 ESCAPE '\\')
      ${extraFilter}
    `;

    return this.run(async (q) => {
      const countRow = extractReturningRows<{ total: number }>(
        await q(
          `SELECT COUNT(*)::int AS "total"
           FROM "member_subscriptions" ms
           JOIN "members" m ON m."id" = ms."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
           JOIN "branches" b ON b."id" = ms."branch_id" AND b."gym_id" = $1::uuid AND b."deleted_at" IS NULL
           JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = $1::uuid AND mp."deleted_at" IS NULL
           WHERE ${baseWhere}`,
          params.slice(0, 7),
        ),
      )[0];
      const total = Number(countRow?.total ?? 0);
      if (total === 0) return { rows: [], total: 0 };

      const raw = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT
             ms."id" AS "subscription_id",
             m."id" AS "member_id",
             m."full_name" AS "member_name",
             m."email" AS "member_email",
             m."phone" AS "member_phone",
             m."gender" AS "member_gender",
             m."photo_url" AS "member_photo",
             b."name" AS "branch_name",
             mp."id" AS "plan_id",
             mp."name" AS "plan_name",
             mp."tier"::text AS "plan_tier",
             ms."currency" AS "currency_code",
             ms."status"::text AS "status",
             COALESCE(m."joined_date", ms."start_date")::text AS "join_date",
             ms."start_date"::text AS "start_date",
             ms."end_date"::text AS "expiry_date",
             (ms."end_date" - $5::date)::int AS "days_left",
             ms."paid_minor"::bigint::text AS "paid_minor",
             ms."due_minor"::bigint::text AS "due_minor",
             ms."created_at" AS "created_at"
           FROM "member_subscriptions" ms
           JOIN "members" m ON m."id" = ms."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
           JOIN "branches" b ON b."id" = ms."branch_id" AND b."gym_id" = $1::uuid AND b."deleted_at" IS NULL
           JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = $1::uuid AND mp."deleted_at" IS NULL
           WHERE ${baseWhere}
           ORDER BY ms."created_at" DESC, ms."id" ASC
           LIMIT $8::int OFFSET $9::int`,
          params,
        ),
      );

      const rows: SalesMembershipRawRow[] = raw.map((r) => ({
        subscriptionId: String(r['subscription_id'] ?? ''),
        memberId: String(r['member_id'] ?? ''),
        memberName: String(r['member_name'] ?? ''),
        memberEmail: r['member_email'] ? String(r['member_email']) : null,
        memberPhone: String(r['member_phone'] ?? ''),
        memberGender: r['member_gender'] ? String(r['member_gender']) : null,
        memberPhoto: r['member_photo'] ? String(r['member_photo']) : null,
        branchName: String(r['branch_name'] ?? ''),
        planId: String(r['plan_id'] ?? ''),
        planName: String(r['plan_name'] ?? ''),
        planTier: String(r['plan_tier'] ?? 'BRONZE'),
        currencyCode: String(r['currency_code'] ?? SALES_MEMBERSHIPS_DEFAULTS.CURRENCY),
        status: String(r['status'] ?? 'ACTIVE'),
        joinDate: String(r['join_date'] ?? ''),
        startDate: String(r['start_date'] ?? ''),
        expiryDate: String(r['expiry_date'] ?? ''),
        daysLeft: Number(r['days_left'] ?? 0),
        paidMinor: String(r['paid_minor'] ?? '0'),
        dueMinor: String(r['due_minor'] ?? '0'),
        createdAt: r['created_at'] instanceof Date ? r['created_at'].toISOString() : String(r['created_at'] ?? ''),
      }));
      return { rows, total };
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
