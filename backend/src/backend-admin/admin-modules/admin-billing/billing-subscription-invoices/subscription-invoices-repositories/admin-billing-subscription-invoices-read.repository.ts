// RESPONSIBILITY: Parameterized read-only MASTER_DB queries for tenant-scoped SaaS invoices (Rules 7, 32, 39B, 70, 94).
// FLOW: QueryService -> ReadRepository -> MasterDataSourceProvider -> MASTER_DB.platform_saas_invoices.

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import type {
  SubscriptionInvoiceRawRow,
  SubscriptionInvoiceStatus,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-types/admin-billing-subscription-invoices.types';

/** Read-only repository scoping every SaaS invoice lookup strictly to verified JWT `gym_id` in MASTER_DB. */
@Injectable()
export class AdminBillingSubscriptionInvoicesReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  async findInvoices(params: {
    readonly gymId: string;
    readonly status: SubscriptionInvoiceStatus | null;
    readonly page: number;
    readonly limit: number;
  }): Promise<{ rows: SubscriptionInvoiceRawRow[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const clauses: string[] = [`i."gym_id" = $1::uuid`, `i."deleted_at" IS NULL`];
      const sqlParams: unknown[] = [params.gymId];
      if (params.status) {
        sqlParams.push(params.status);
        clauses.push(`i."status" = $${sqlParams.length}::"plat_saas_inv_status_enum"`);
      }
      const whereSql = clauses.join(' AND ');

      const countSql = `SELECT COUNT(*)::int AS "total" FROM "platform_saas_invoices" i WHERE ${whereSql}`;
      const countRows = extractReturningRows<{ total: number }>(await runner.query(countSql, sqlParams));
      const total = Number(countRows[0]?.total ?? 0);

      const offset = (params.page - 1) * params.limit;
      const listParams = [...sqlParams, params.limit, offset];
      const listSql = `
        SELECT
          i."id",
          i."invoice_number",
          i."issued_at",
          i."due_at",
          i."paid_at",
          i."created_at",
          i."subtotal_minor",
          i."discount_minor",
          i."tax_minor",
          i."total_minor",
          i."currency",
          i."status",
          i."invoice_type",
          COALESCE(i."plan_name", p."name") AS "plan_name",
          p."billing_cycle",
          (i."pdf_object_key" IS NOT NULL AND char_length(btrim(i."pdf_object_key")) > 0) AS "has_pdf",
          i."notes"
        FROM "platform_saas_invoices" i
        LEFT JOIN "platform_saas_subscriptions" s ON s."id" = i."subscription_id" AND s."gym_id" = i."gym_id"
        LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
        WHERE ${whereSql}
        ORDER BY COALESCE(i."issued_at", i."created_at") DESC, i."id" ASC
        LIMIT $${listParams.length - 1}::int OFFSET $${listParams.length}::int
      `;
      const rows = extractReturningRows<SubscriptionInvoiceRawRow>(await runner.query(listSql, listParams));
      return { rows, total };
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }

  /** Fetches one tenant-scoped invoice joined with gym_name for PDF generation. */
  async findInvoiceById(
    gymId: string,
    invoiceId: string,
  ): Promise<(SubscriptionInvoiceRawRow & { gym_name?: string | null }) | null> {
    const ds = await this.masterDb.getDataSource();
    const runner = ds.createQueryRunner();
    await runner.connect();
    try {
      await runner.query(`SET statement_timeout = ${TIMEOUT_CONFIG.DB_QUERY_DEFAULT_MS}`);
      const sql = `
        SELECT
          i."id",
          i."invoice_number",
          i."issued_at",
          i."due_at",
          i."paid_at",
          i."created_at",
          i."subtotal_minor",
          i."discount_minor",
          i."tax_minor",
          i."total_minor",
          i."currency",
          i."status",
          i."invoice_type",
          COALESCE(i."plan_name", p."name") AS "plan_name",
          p."billing_cycle",
          true AS "has_pdf",
          i."notes",
          g."gym_name"
        FROM "platform_saas_invoices" i
        LEFT JOIN "platform_gyms" g ON g."id" = i."gym_id"
        LEFT JOIN "platform_saas_subscriptions" s ON s."id" = i."subscription_id" AND s."gym_id" = i."gym_id"
        LEFT JOIN "platform_saas_plans" p ON p."id" = s."plan_id"
        WHERE i."gym_id" = $1::uuid AND i."id" = $2::uuid AND i."deleted_at" IS NULL
        LIMIT 1
      `;
      const rows = extractReturningRows<SubscriptionInvoiceRawRow & { gym_name?: string | null }>(
        await runner.query(sql, [gymId, invoiceId]),
      );
      return rows[0] ?? null;
    } finally {
      await runner.query('RESET statement_timeout').catch(() => undefined);
      await runner.release();
    }
  }
}
