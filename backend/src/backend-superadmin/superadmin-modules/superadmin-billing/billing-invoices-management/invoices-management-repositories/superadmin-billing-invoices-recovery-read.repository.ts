// RESPONSIBILITY: Read-only MASTER_DB aggregation queries for GET /invoices/recovery-center (currency-safe, zero fabricated rows — Rules 70, 109, 122).
// FLOW: QueryService -> RecoveryReadRepository -> platform_saas_invoices + platform_gyms + platform_settings.

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { SUPERADMIN_INVOICES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';

import type {
  RawReconciliationInvoiceRow,
  RawRecoveryInvoiceRow,
  RawRecoveryPolicySettingRow,
  RawRecoverySummaryRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

/** Dedicated read repository keeping recovery-center aggregations isolated and under Rule 75 limits. */
@Injectable()
export class SuperadminBillingInvoicesRecoveryReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Aggregates dominant-currency failed/recovery/recovered/unrecovered totals without cross-currency summing. */
  async fetchSummary(): Promise<RawRecoverySummaryRow | undefined> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(`
      WITH dom AS (
        SELECT "currency"
        FROM "platform_saas_invoices"
        WHERE "deleted_at" IS NULL AND "status" IN ('FAILED', 'OVERDUE')
        GROUP BY "currency"
        ORDER BY COUNT(*) DESC, "currency" ASC
        LIMIT 1
      ),
      chosen AS (
        SELECT COALESCE((SELECT "currency" FROM dom), 'INR') AS "dominant_currency"
      )
      SELECT
        c."dominant_currency",
        COUNT(*) FILTER (WHERE i."status" = 'FAILED')::bigint AS "failed_count",
        COUNT(*) FILTER (WHERE i."status" IN ('FAILED', 'OVERDUE') AND (i."recovery_attempts" > 0 OR i."status" = 'FAILED'))::bigint AS "in_recovery_count",
        COALESCE(SUM(i."total_minor") FILTER (WHERE i."status" = 'PAID' AND i."recovery_attempts" > 0 AND i."currency" = c."dominant_currency"), 0)::bigint AS "recovered_income_minor",
        COALESCE(SUM(i."total_minor") FILTER (WHERE i."status" IN ('FAILED', 'OVERDUE') AND i."currency" = c."dominant_currency"), 0)::bigint AS "unrecovered_income_minor"
      FROM chosen c
      LEFT JOIN "platform_saas_invoices" i ON i."deleted_at" IS NULL
      GROUP BY c."dominant_currency"
    `);
    return extractReturningRows<RawRecoverySummaryRow>(raw)[0];
  }

  /** Lists bounded FAILED/OVERDUE invoices ordered by oldest due date first. */
  async fetchRecoveryRows(): Promise<RawRecoveryInvoiceRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT
         g."gym_name",
         i."invoice_number",
         i."total_minor",
         i."currency",
         i."recovery_attempts",
         i."next_retry_at",
         GREATEST(0, (CURRENT_DATE - COALESCE(i."due_at", i."issued_at", i."created_at")::date))::integer AS "days_late",
         i."failure_reason"
       FROM "platform_saas_invoices" i
       LEFT JOIN "platform_gyms" g ON g."id" = i."gym_id"
       WHERE i."deleted_at" IS NULL AND i."status" IN ('FAILED', 'OVERDUE')
       ORDER BY COALESCE(i."due_at", i."issued_at", i."created_at") ASC, i."id" ASC
       LIMIT $1`,
      [SUPERADMIN_INVOICES_LIMITS.MAX_RECOVERY_ROWS],
    );
    return extractReturningRows<RawRecoveryInvoiceRow>(raw);
  }

  /** Lists real VOID invoices as reconciliation entries (zero fabricated refunds/credit notes). */
  async fetchReconciliationRows(): Promise<RawReconciliationInvoiceRow[]> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT g."gym_name", i."total_minor", i."currency", i."status"
       FROM "platform_saas_invoices" i
       LEFT JOIN "platform_gyms" g ON g."id" = i."gym_id"
       WHERE i."deleted_at" IS NULL AND i."status" = 'VOID'
       ORDER BY i."updated_at" DESC, i."id" DESC
       LIMIT $1`,
      [SUPERADMIN_INVOICES_LIMITS.MAX_RECONCILIATION_ROWS],
    );
    return extractReturningRows<RawReconciliationInvoiceRow>(raw);
  }

  /** Reads optional invoice_recovery_policy JSON from platform_settings (returns undefined if absent). */
  async fetchPolicySetting(): Promise<RawRecoveryPolicySettingRow | undefined> {
    const ds = await this.masterDb.getDataSource();
    const raw: unknown = await ds.query(
      `SELECT "setting_value_json"
       FROM "platform_settings"
       WHERE "setting_key" = $1 AND "deleted_at" IS NULL
       LIMIT 1`,
      [SUPERADMIN_INVOICES_LIMITS.POLICY_SETTING_KEY],
    );
    return extractReturningRows<RawRecoveryPolicySettingRow>(raw)[0];
  }
}
