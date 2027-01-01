// RESPONSIBILITY: Parameterized TENANT_DB read queries for active gym payment methods excluding gateway_token_id (Rules 7, 35, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import type { RawPaymentMethodRow } from '@/backend-admin/admin-modules/admin-billing/billing-subscription-payment-methods/subscription-payment-methods-types/admin-billing-subscription-payment-methods.types';

/** Read repository enforcing gym_id isolation and omitting secret gateway_token_id column. */
@Injectable()
export class AdminBillingSubscriptionPaymentMethodsReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Returns active saved payment methods ordered deterministically (`is_default DESC, created_at DESC, id ASC`). */
  async findActiveByGym(gymId: string): Promise<RawPaymentMethodRow[]> {
    const sql = `
      SELECT "id", "method_type", "brand", "last4", "upi_id_masked",
             "bank_name", "expiry_month", "expiry_year", "is_default"
      FROM "tenant_payment_methods"
      WHERE "gym_id" = $1::uuid AND "deleted_at" IS NULL
      ORDER BY "is_default" DESC, "created_at" DESC, "id" ASC`;

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const raw: unknown = await runner.query(sql, [gymId]);
      return extractReturningRows<RawPaymentMethodRow>(raw);
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
