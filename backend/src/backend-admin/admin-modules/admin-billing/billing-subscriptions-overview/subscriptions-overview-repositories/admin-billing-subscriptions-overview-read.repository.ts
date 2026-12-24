// RESPONSIBILITY: Read-only MASTER_DB subscription/invoice queries + TENANT_DB active branch count (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> MASTER_DB + TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';
import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { ActiveSubscriptionRawRow } from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-types/admin-billing-subscriptions-overview.types';

/** Read-only repository keeping MASTER_DB and TENANT_DB queries strictly separated. */
@Injectable()
export class AdminBillingSubscriptionsOverviewReadRepository {
  constructor(
    private readonly masterDb: MasterDataSourceProvider,
    private readonly tenantDbManager: TenantDataSourceManagerService,
  ) {}

  async findActiveSubscription(gymId: string): Promise<ActiveSubscriptionRawRow | null> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          s."id", s."plan_id", p."code" AS "plan_code", p."name" AS "plan_name",
          s."status", s."auto_renew", s."starts_at", s."expires_at",
          p."currency", p."billing_cycle", p."price_minor", p."price_annual_minor",
          p."member_limit", p."max_staff", p."db_limit_gb", p."binary_limit_gb"
        FROM "platform_saas_subscriptions" s
        INNER JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
        WHERE s."gym_id" = $1::uuid
          AND s."deleted_at" IS NULL
          AND s."status" IN ('ACTIVE', 'TRIAL', 'PAST_DUE')
        ORDER BY s."expires_at" DESC, s."created_at" DESC
        LIMIT 1
      `;
      return extractReturningRows<ActiveSubscriptionRawRow>(await runner.query(sql, [gymId]))[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async countInvoices(gymId: string): Promise<number> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `SELECT COUNT(*)::int AS "cnt" FROM "platform_saas_invoices" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`;
      return Number(extractReturningRows<{ cnt: number }>(await runner.query(sql, [gymId]))[0]?.cnt ?? 0);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async countActiveTenantBranches(gymId: string): Promise<number> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `SELECT COUNT(*)::int AS "cnt" FROM "branches" WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL`;
      return Number(extractReturningRows<{ cnt: number }>(await runner.query(sql, [gymId]))[0]?.cnt ?? 0);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
