// RESPONSIBILITY: Read-only TENANT_DB repository aggregating plan receivables, receipts, renewals, and finalized refunds (Rules 7, 39B, 70, 118).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { SALES_MEM_REPORT_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-constants/admin-sales-membership-report.constants';

import type {
  SalesMemReportRawPlanRow,
  SalesMemReportRawRefundSummary,
  SalesMemReportWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-types/admin-sales-membership-report.types';

/** Read-only repository powering `GET /api/v1/admin/sales/membership-report`. */
@Injectable()
export class AdminSalesMembershipReportReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    return this.run(async (q) => {
      const row = extractReturningRows<{ business_timezone: string }>(
        await q(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`,
          [gymId],
        ),
      )[0];
      return row?.business_timezone?.trim() || SALES_MEM_REPORT_DEFAULTS.TIMEZONE;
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

  async fetchPlanRows(
    gymId: string,
    w: SalesMemReportWindow,
    branchId?: string,
    ilikeSearch?: string,
  ): Promise<SalesMemReportRawPlanRow[]> {
    return this.run(async (q) => {
      const rows = extractReturningRows<Record<string, unknown>>(
        await q(
          `WITH scoped_subs AS (
             SELECT
               ms."id", ms."plan_id", ms."member_id", ms."coupon_id",
               ms."total_minor", ms."paid_minor", ms."due_minor",
               ms."status", ms."start_date", ms."created_at"
             FROM "member_subscriptions" ms
             WHERE ms."gym_id" = $1::uuid
               AND ($2::uuid IS NULL OR ms."branch_id" = $2::uuid)
               AND ms."deleted_at" IS NULL
               AND ms."status" <> 'CANCELLED'::"member_subs_status_enum"
               AND ms."start_date" BETWEEN $3::date AND $4::date
           )
           SELECT
             mp."id" AS "plan_id",
             mp."name" AS "plan_name",
             mp."currency" AS "currency_code",
             COUNT(DISTINCT s."member_id")::int AS "total_members",
             COUNT(DISTINCT s."member_id") FILTER (WHERE s."status" = 'ACTIVE'::"member_subs_status_enum")::int AS "active_members",
             COALESCE(SUM(s."total_minor"), 0)::bigint::text AS "receivable_minor",
             COALESCE(SUM(s."paid_minor"), 0)::bigint::text AS "received_minor",
             COALESCE(SUM(s."due_minor"), 0)::bigint::text AS "remaining_minor",
             COUNT(*) FILTER (WHERE EXISTS (
               SELECT 1 FROM "member_subscriptions" prev
               WHERE prev."gym_id" = $1::uuid AND prev."member_id" = s."member_id"
                 AND prev."plan_id" = s."plan_id" AND prev."id" <> s."id"
                 AND prev."deleted_at" IS NULL
                 AND prev."status" <> 'CANCELLED'::"member_subs_status_enum"
                 AND (prev."start_date" < s."start_date" OR (prev."start_date" = s."start_date" AND prev."created_at" < s."created_at"))
             ))::int AS "renewal_count",
               (SELECT COALESCE(SUM(r."amount_minor"), 0)::bigint::text
                FROM "payment_refunds" r
                JOIN "payments" p ON p."id" = r."payment_id" AND p."gym_id" = $1::uuid AND p."deleted_at" IS NULL
                LEFT JOIN "member_subscriptions" rms ON rms."id" = p."subscription_id" AND rms."gym_id" = $1::uuid AND rms."deleted_at" IS NULL
                WHERE r."gym_id" = $1::uuid
                  AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid)
                  AND r."deleted_at" IS NULL
                  AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
                  AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $6)::date BETWEEN $3::date AND $4::date
                  AND COALESCE(p."plan_id", rms."plan_id") = mp."id") AS "refund_minor",
             (SELECT m."referral_source" FROM scoped_subs rs
                JOIN "members" m ON m."id" = rs."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
              WHERE rs."plan_id" = mp."id" AND m."referral_source" IS NOT NULL
              GROUP BY m."referral_source" ORDER BY COUNT(*) DESC, m."referral_source" ASC LIMIT 1) AS "referral_source",
             (SELECT c."code" FROM scoped_subs cs
                JOIN "coupons" c ON c."id" = cs."coupon_id" AND c."gym_id" = $1::uuid AND c."deleted_at" IS NULL
              WHERE cs."plan_id" = mp."id"
              GROUP BY c."code" ORDER BY COUNT(*) DESC, c."code" ASC LIMIT 1) AS "coupon_code"
           FROM "membership_plans" mp
           JOIN scoped_subs s ON s."plan_id" = mp."id"
           WHERE mp."gym_id" = $1::uuid
             AND mp."deleted_at" IS NULL
             AND ($5::text IS NULL OR mp."name" ILIKE $5 ESCAPE '\\')
           GROUP BY mp."id", mp."name", mp."currency"
           ORDER BY SUM(s."total_minor") DESC, mp."name" ASC`,
          [gymId, branchId ?? null, w.startDate, w.endDate, ilikeSearch ?? null, w.timezone],
        ),
      );
      return rows.map((r) => ({
        planId: String(r['plan_id'] ?? ''),
        planName: String(r['plan_name'] ?? ''),
        currencyCode: String(r['currency_code'] ?? SALES_MEM_REPORT_DEFAULTS.CURRENCY),
        totalMembers: Number(r['total_members'] ?? 0),
        activeMembers: Number(r['active_members'] ?? 0),
        receivableMinor: String(r['receivable_minor'] ?? '0'),
        receivedMinor: String(r['received_minor'] ?? '0'),
        remainingMinor: String(r['remaining_minor'] ?? '0'),
        renewalCount: Number(r['renewal_count'] ?? 0),
        refundMinor: String(r['refund_minor'] ?? '0'),
        referralSource: r['referral_source'] ? String(r['referral_source']) : null,
        couponCode: r['coupon_code'] ? String(r['coupon_code']) : null,
      }));
    });
  }

  async fetchRefundTotals(gymId: string, w: SalesMemReportWindow, branchId?: string): Promise<SalesMemReportRawRefundSummary> {
    return this.run(async (q) => {
      const row = extractReturningRows<{
        refunds_minor: string;
        unattributed_refunds_minor: string;
        currency_code: string | null;
      }>(
        await q(
          `SELECT
             COALESCE(SUM(r."amount_minor"), 0)::bigint::text AS "refunds_minor",
             COALESCE(SUM(r."amount_minor") FILTER (WHERE COALESCE(p."plan_id", rms."plan_id") IS NULL), 0)::bigint::text AS "unattributed_refunds_minor",
             MAX(r."currency") AS "currency_code"
           FROM "payment_refunds" r
           LEFT JOIN "payments" p ON p."id" = r."payment_id" AND p."gym_id" = $1::uuid AND p."deleted_at" IS NULL
           LEFT JOIN "member_subscriptions" rms ON rms."id" = p."subscription_id" AND rms."gym_id" = $1::uuid AND rms."deleted_at" IS NULL
           WHERE r."gym_id" = $1::uuid
             AND ($2::uuid IS NULL OR r."branch_id" = $2::uuid)
             AND r."deleted_at" IS NULL
             AND r."status" IN ('PROCESSED'::"payment_refunds_status_enum", 'DISBURSED'::"payment_refunds_status_enum")
             AND (COALESCE(r."processed_at", r."created_at") AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date`,
          [gymId, branchId ?? null, w.startDate, w.endDate, w.timezone],
        ),
      )[0];
      return {
        refundsMinor: String(row?.refunds_minor ?? '0'),
        unattributedRefundsMinor: String(row?.unattributed_refunds_minor ?? '0'),
        currencyCode: row?.currency_code ?? null,
      };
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
