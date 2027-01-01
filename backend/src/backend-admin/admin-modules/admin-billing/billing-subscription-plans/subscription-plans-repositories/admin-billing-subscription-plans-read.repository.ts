// RESPONSIBILITY: Parameterized read-only MASTER_DB queries for public SaaS plans and caller gym's current plan (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> MasterDataSourceProvider -> MASTER_DB.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type { SaasPlanCatalogRawRow } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-types/admin-billing-subscription-plans.types';

/** Read-only repository fetching public active SaaS plans and current gym subscription planId from MASTER_DB. */
@Injectable()
export class AdminBillingSubscriptionPlansReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  async listPublicActivePlans(): Promise<SaasPlanCatalogRawRow[]> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          "id", "code", "name", "description",
          "price_minor", "price_annual_minor", "setup_fee_minor",
          "currency", "billing_cycle", "branch_limit", "member_limit",
          "max_staff", "db_limit_gb", "binary_limit_gb", "features_json"
        FROM "platform_saas_plans"
        WHERE "is_active" = true AND "is_public" = true AND "deleted_at" IS NULL
        ORDER BY "price_minor" ASC, "id" ASC
      `;
      return extractReturningRows<SaasPlanCatalogRawRow>(await runner.query(sql));
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  async findCurrentPlanIdForGym(gymId: string): Promise<string | null> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT "plan_id"
        FROM "platform_saas_subscriptions"
        WHERE "gym_id" = $1::uuid
          AND "deleted_at" IS NULL
          AND "status" IN ('ACTIVE', 'TRIAL', 'PAST_DUE')
        ORDER BY "expires_at" DESC, "created_at" DESC
        LIMIT 1
      `;
      return extractReturningRows<{ plan_id: string }>(await runner.query(sql, [gymId]))[0]?.plan_id ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
