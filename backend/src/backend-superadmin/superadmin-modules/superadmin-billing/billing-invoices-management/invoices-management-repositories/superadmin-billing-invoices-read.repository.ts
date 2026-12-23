// RESPONSIBILITY: Read-only MASTER_DB queries for invoice list, single lookup, tenant selector, and bounded CSV export (Rules 7, 70, 94).
// FLOW: QueryService -> ReadRepository -> MASTER_DB.platform_saas_invoices (+ authorized read-only joins).

import { Injectable } from '@nestjs/common';

import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { MasterDataSourceProvider } from '@/infrastructure/database/master-datasource.provider';

import { SUPERADMIN_INVOICES_LIMITS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-constants/superadmin-billing-invoices-management.constants';
import {
  buildInvoiceWhereClause,
  INVOICE_SELECT_SQL,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-repositories/superadmin-billing-invoices-audit.utils';

import type {
  NormalizedInvoiceFilters,
  RawInvoiceTenantRow,
  RawPlatformInvoiceRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices-management/invoices-management-types/superadmin-billing-invoices-management.types';

interface CountRow {
  total: string | number;
}

/** Read repository serving paginated invoices, tenant options, single invoice lookup, and export rows. */
@Injectable()
export class SuperadminBillingInvoicesReadRepository {
  constructor(private readonly masterDb: MasterDataSourceProvider) {}

  /** Queries paginated active non-void invoices matching filters with matching total count. */
  async listInvoices(
    filters: NormalizedInvoiceFilters,
    page: number,
    limit: number,
  ): Promise<{ rows: RawPlatformInvoiceRow[]; total: number }> {
    const ds = await this.masterDb.getDataSource();
    const { whereSql, params } = buildInvoiceWhereClause(filters);
    const countRaw: unknown = await ds.query(
      `SELECT COUNT(*)::bigint AS "total"
       FROM "platform_saas_invoices" i
       LEFT JOIN "platform_gyms" g ON g."id" = i."gym_id"
       ${whereSql}`,
      params,
    );
    const total = Number(extractReturningRows<CountRow>(countRaw)[0]?.total ?? 0);
    if (total === 0) return { rows: [], total: 0 };

    const offset = (page - 1) * limit;
    const rowsRaw: unknown = await ds.query(
      `${INVOICE_SELECT_SQL}
       ${whereSql}
       ORDER BY COALESCE(i."issued_at", i."created_at") DESC, i."id" DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, limit, offset],
    );
    return { rows: extractReturningRows<RawPlatformInvoiceRow>(rowsRaw), total };
  }

  /** Fetches bounded invoice rows for safe CSV export generation. */
  async listForExport(filters: NormalizedInvoiceFilters): Promise<RawPlatformInvoiceRow[]> {
    const ds = await this.masterDb.getDataSource();
    const { whereSql, params } = buildInvoiceWhereClause(filters);
    const rowsRaw: unknown = await ds.query(
      `${INVOICE_SELECT_SQL}
       ${whereSql}
       ORDER BY COALESCE(i."issued_at", i."created_at") DESC, i."id" DESC
       LIMIT $${params.length + 1}`,
      [...params, SUPERADMIN_INVOICES_LIMITS.MAX_EXPORT_ROWS],
    );
    return extractReturningRows<RawPlatformInvoiceRow>(rowsRaw);
  }

  /** Loads one active invoice row by UUID (used for PDF download lookup and resend check). */
  async findById(invoiceId: string): Promise<RawPlatformInvoiceRow | null> {
    const ds = await this.masterDb.getDataSource();
    const rowsRaw: unknown = await ds.query(
      `${INVOICE_SELECT_SQL}
       WHERE i."id" = $1 AND i."deleted_at" IS NULL
       LIMIT 1`,
      [invoiceId],
    );
    return extractReturningRows<RawPlatformInvoiceRow>(rowsRaw)[0] ?? null;
  }

  /** Lists active gym tenants (minimal non-PII selector projection capped at 500 rows). */
  async listTenants(): Promise<RawInvoiceTenantRow[]> {
    const ds = await this.masterDb.getDataSource();
    const rowsRaw: unknown = await ds.query(
      `SELECT "id", "gym_name", "plan_label"
       FROM "platform_gyms"
       WHERE "deleted_at" IS NULL
       ORDER BY "gym_name" ASC, "id" ASC
       LIMIT $1`,
      [SUPERADMIN_INVOICES_LIMITS.MAX_TENANTS],
    );
    return extractReturningRows<RawInvoiceTenantRow>(rowsRaw);
  }
}
