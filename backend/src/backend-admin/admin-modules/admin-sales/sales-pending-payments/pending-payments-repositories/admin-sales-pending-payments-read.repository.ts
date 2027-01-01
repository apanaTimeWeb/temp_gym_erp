// RESPONSIBILITY: Read-only TENANT_DB repository for paginated pending dues (`due_minor > 0`) and overdue calculation (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { SALES_PENDING_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-constants/admin-sales-pending-payments.constants';

import type {
  SalesPendingRawRow,
  SalesPendingWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-pending-payments/pending-payments-types/admin-sales-pending-payments.types';

/** Read-only repository powering `GET /api/v1/admin/sales/pending-payments`. */
@Injectable()
export class AdminSalesPendingPaymentsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    return this.run(async (q) => {
      const row = extractReturningRows<{ business_timezone: string }>(
        await q(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`,
          [gymId],
        ),
      )[0];
      return row?.business_timezone?.trim() || SALES_PENDING_DEFAULTS.TIMEZONE;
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

  async fetchPendingPage(input: {
    gymId: string;
    window: SalesPendingWindow;
    branchId?: string;
    ilikeSearch?: string;
    page: number;
    limit: number;
  }): Promise<{ rows: SalesPendingRawRow[]; total: number }> {
    const offset = (input.page - 1) * input.limit;
    const baseWhere = `
      ms."gym_id" = $1::uuid
      AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid)
      AND ms."deleted_at" IS NULL
      AND ms."status" <> 'CANCELLED'::"member_subs_status_enum"
      AND ms."due_minor" > 0
      AND (ms."created_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
      AND ($6::text IS NULL OR m."full_name" ILIKE $6 ESCAPE '\\' OR COALESCE(m."email", '') ILIKE $6 ESCAPE '\\' OR m."phone" ILIKE $6 ESCAPE '\\' OR mp."name" ILIKE $6 ESCAPE '\\')
    `;
    const filterParams = [
      input.gymId,
      input.branchId ?? null,
      input.window.startDate,
      input.window.endDate,
      input.window.timezone,
      input.ilikeSearch ?? null,
    ];

    return this.run(async (q) => {
      const countRow = extractReturningRows<{ total: number }>(
        await q(
          `SELECT COUNT(*)::int AS "total"
           FROM "member_subscriptions" ms
           JOIN "members" m ON m."id" = ms."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
           JOIN "branches" b ON b."id" = ms."branch_id" AND b."gym_id" = $1::uuid AND b."deleted_at" IS NULL
           JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = $1::uuid AND mp."deleted_at" IS NULL
           WHERE ${baseWhere}`,
          filterParams,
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
             ms."currency" AS "currency_code",
             COALESCE(m."joined_date", ms."start_date")::text AS "join_date",
             ms."start_date"::text AS "start_date",
             ms."end_date"::text AS "expiry_date",
             GREATEST(0, ($7::date - ms."end_date"))::int AS "days_overdue",
             ms."paid_minor"::bigint::text AS "paid_minor",
             ms."due_minor"::bigint::text AS "due_minor",
             ms."created_at" AS "created_at"
           FROM "member_subscriptions" ms
           JOIN "members" m ON m."id" = ms."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
           JOIN "branches" b ON b."id" = ms."branch_id" AND b."gym_id" = $1::uuid AND b."deleted_at" IS NULL
           JOIN "membership_plans" mp ON mp."id" = ms."plan_id" AND mp."gym_id" = $1::uuid AND mp."deleted_at" IS NULL
           WHERE ${baseWhere}
           ORDER BY GREATEST(0, ($7::date - ms."end_date")) DESC, ms."due_minor" DESC, ms."id" ASC
           LIMIT $8::int OFFSET $9::int`,
          [...filterParams, input.window.todayInTz, input.limit, offset],
        ),
      );

      const rows: SalesPendingRawRow[] = raw.map((r) => ({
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
        currencyCode: String(r['currency_code'] ?? SALES_PENDING_DEFAULTS.CURRENCY),
        joinDate: String(r['join_date'] ?? ''),
        startDate: String(r['start_date'] ?? ''),
        expiryDate: String(r['expiry_date'] ?? ''),
        daysOverdue: Number(r['days_overdue'] ?? 0),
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
