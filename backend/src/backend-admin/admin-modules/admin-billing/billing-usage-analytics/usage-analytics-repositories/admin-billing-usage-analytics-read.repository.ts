// RESPONSIBILITY: Parameterized read-only MASTER_DB (subscription + usage meters) and TENANT_DB (members, staff, branches) counts (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> MASTER_DB + TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { USAGE_HISTORY_DAYS } from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-constants/admin-billing-usage-analytics.constants';

import type {
  TenantResourceCounts,
  UsageMeterRawRow,
  UsagePlanCatalogRawRow,
  UsageSubscriptionRawRow,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-types/admin-billing-usage-analytics.types';

/** Read-only repository maintaining strict MASTER_DB vs TENANT_DB separation. */
@Injectable()
export class AdminBillingUsageAnalyticsReadRepository {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDbManager: TenantDataSourceManagerService,
  ) {}

  async findActiveSubscription(gymId: string): Promise<UsageSubscriptionRawRow | null> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          s."id", s."plan_id", p."code" AS "plan_code", p."name" AS "plan_name",
          p."price_minor", p."currency", s."expires_at",
          p."member_limit", p."max_staff", p."branch_limit",
          p."db_limit_gb", p."binary_limit_gb"
        FROM "platform_saas_subscriptions" s
        INNER JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
        WHERE s."gym_id" = $1::uuid AND s."deleted_at" IS NULL AND s."status" IN ('ACTIVE', 'TRIAL', 'PAST_DUE')
        ORDER BY s."expires_at" DESC, s."created_at" DESC
        LIMIT 1
      `;
      return extractReturningRows<UsageSubscriptionRawRow>(await runner.query(sql, [gymId]))[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchActivePlans(): Promise<UsagePlanCatalogRawRow[]> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          "id", "code", "name", "price_minor", "currency", "billing_cycle"::text AS "billing_cycle",
          "member_limit", "max_staff", "branch_limit", "db_limit_gb", "binary_limit_gb"
        FROM "platform_saas_plans"
        WHERE "is_active" = true AND "is_public" = true AND "deleted_at" IS NULL
        ORDER BY "price_minor" ASC, "id" ASC
      `;
      return extractReturningRows<UsagePlanCatalogRawRow>(await runner.query(sql));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchUsageMeters(gymId: string): Promise<UsageMeterRawRow[]> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT "metric_key", "metric_value", "period_date"
        FROM "platform_usage_meters"
        WHERE "gym_id" = $1::uuid
          AND "deleted_at" IS NULL
          AND "period_date" >= (CURRENT_DATE - $2::int)
        ORDER BY "period_date" DESC, "metric_key" ASC
      `;
      return extractReturningRows<UsageMeterRawRow>(await runner.query(sql, [gymId, USAGE_HISTORY_DAYS]));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async fetchTenantResourceCounts(gymId: string): Promise<TenantResourceCounts> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          (SELECT COUNT(*)::int FROM "members" WHERE "gym_id" = $1::uuid AND "status" = 'ACTIVE'::"members_status_enum" AND "deleted_at" IS NULL) AS "active_members",
          (SELECT COUNT(*)::int FROM "staff" WHERE "gym_id" = $1::uuid AND "status" = 'ACTIVE'::"staff_status_enum" AND "deleted_at" IS NULL) AS "staff_count",
          (SELECT COUNT(*)::int FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL) AS "branch_count"
      `;
      const row = extractReturningRows<{ active_members: number; staff_count: number; branch_count: number }>(
        await runner.query(sql, [gymId]),
      )[0];
      return {
        activeMembers: Number(row?.active_members ?? 0),
        staffCount: Number(row?.staff_count ?? 0),
        branchCount: Number(row?.branch_count ?? 0),
      };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
