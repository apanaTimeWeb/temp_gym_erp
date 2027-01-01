// RESPONSIBILITY: Read-only TENANT_DB repository for store orders (batched items), PAID summary revenue, and low-stock SKUs (Rules 7, 39B, 70).
// FLOW: QueryService -> ReadRepository -> TENANT_DB (statement_timeout enforced & reset).

import { Injectable } from '@nestjs/common';

import { TIMEOUT_CONFIG } from '@/core/config/timeout.config';
import { extractReturningRows } from '@/core/utils/sql-returning.utils';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { SALES_STORE_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-constants/admin-sales-store-sales.constants';

import type {
  SalesStoreOrderItemRawRow,
  SalesStoreOrderRawRow,
  SalesStoreProductRawRow,
  SalesStoreSummaryRaw,
  SalesStoreWindow,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-types/admin-sales-store-sales.types';

/** Read-only repository powering `GET /api/v1/admin/sales/store-{orders,summary}`. */
@Injectable()
export class AdminSalesStoreSalesReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  async getTenantTimezone(gymId: string): Promise<string> {
    return this.run(async (q) => {
      const row = extractReturningRows<{ business_timezone: string }>(
        await q(
          `SELECT "business_timezone" FROM "tenant_settings" WHERE "gym_id" = $1::uuid AND "setting_key" = 'general' AND "deleted_at" IS NULL LIMIT 1`,
          [gymId],
        ),
      )[0];
      return row?.business_timezone?.trim() || SALES_STORE_DEFAULTS.TIMEZONE;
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

  async fetchOrdersPage(input: {
    gymId: string;
    window: SalesStoreWindow;
    branchId?: string;
    ilikeSearch?: string;
    page: number;
    limit: number;
  }): Promise<{ rows: SalesStoreOrderRawRow[]; items: SalesStoreOrderItemRawRow[]; total: number }> {
    const offset = (input.page - 1) * input.limit;
    const baseWhere = `
      so."gym_id" = $1::uuid
      AND ($2::uuid IS NULL OR so."branch_id" = $2::uuid)
      AND so."deleted_at" IS NULL
      AND (so."created_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
      AND ($6::text IS NULL OR so."order_number" ILIKE $6 ESCAPE '\\' OR so."status"::text ILIKE $6 ESCAPE '\\'
           OR EXISTS (
             SELECT 1 FROM "store_order_items" soi
             JOIN "store_products" sp ON sp."id" = soi."product_id" AND sp."gym_id" = $1::uuid
             WHERE soi."order_id" = so."id" AND soi."gym_id" = $1::uuid AND soi."deleted_at" IS NULL
               AND sp."name" ILIKE $6 ESCAPE '\\'
           ))
    `;
    const filterParams = [input.gymId, input.branchId ?? null, input.window.startDate, input.window.endDate, input.window.timezone, input.ilikeSearch ?? null];

    return this.run(async (q) => {
      const countRow = extractReturningRows<{ total: number }>(
        await q(`SELECT COUNT(*)::int AS "total" FROM "store_orders" so WHERE ${baseWhere}`, filterParams),
      )[0];
      const total = Number(countRow?.total ?? 0);
      if (total === 0) return { rows: [], items: [], total: 0 };

      const raw = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT
             so."id", so."order_number", so."branch_id", so."member_id",
             m."phone" AS "member_phone",
             so."total_minor"::bigint::text AS "total_minor",
             so."currency" AS "currency_code",
             so."method" AS "method",
             so."status"::text AS "status",
             so."created_at"
           FROM "store_orders" so
           LEFT JOIN "members" m ON m."id" = so."member_id" AND m."gym_id" = $1::uuid AND m."deleted_at" IS NULL
           WHERE ${baseWhere}
           ORDER BY so."created_at" DESC, so."id" ASC
           LIMIT $7::int OFFSET $8::int`,
          [...filterParams, input.limit, offset],
        ),
      );
      const rows: SalesStoreOrderRawRow[] = raw.map((r) => ({
        id: String(r['id'] ?? ''),
        orderNumber: String(r['order_number'] ?? ''),
        branchId: String(r['branch_id'] ?? ''),
        memberId: r['member_id'] ? String(r['member_id']) : null,
        memberPhone: r['member_phone'] ? String(r['member_phone']) : null,
        totalMinor: String(r['total_minor'] ?? '0'),
        currencyCode: String(r['currency_code'] ?? SALES_STORE_DEFAULTS.CURRENCY),
        method: r['method'] ? String(r['method']) : null,
        status: String(r['status'] ?? 'PENDING'),
        createdAt: r['created_at'] instanceof Date ? r['created_at'].toISOString() : String(r['created_at'] ?? ''),
      }));

      const orderIds = rows.map((r) => r.id);
      const itemRaw = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT
             soi."order_id", soi."id", soi."quantity",
             soi."unit_price_minor"::bigint::text AS "unit_price_minor",
             soi."line_total_minor"::bigint::text AS "line_total_minor",
             sp."name" AS "product_name"
           FROM "store_order_items" soi
           JOIN "store_products" sp ON sp."id" = soi."product_id" AND sp."gym_id" = $1::uuid
           WHERE soi."gym_id" = $1::uuid
             AND soi."order_id" = ANY($2::uuid[])
             AND soi."deleted_at" IS NULL
           ORDER BY soi."id" ASC`,
          [input.gymId, orderIds],
        ),
      );
      const items: SalesStoreOrderItemRawRow[] = itemRaw.map((i) => ({
        orderId: String(i['order_id'] ?? ''),
        id: String(i['id'] ?? ''),
        quantity: Number(i['quantity'] ?? 0),
        unitPriceMinor: String(i['unit_price_minor'] ?? '0'),
        lineTotalMinor: String(i['line_total_minor'] ?? '0'),
        productName: String(i['product_name'] ?? ''),
      }));

      return { rows, items, total };
    });
  }

  async fetchSummary(input: {
    gymId: string;
    window: SalesStoreWindow;
    branchId?: string;
    ilikeSearch?: string;
  }): Promise<SalesStoreSummaryRaw> {
    return this.run(async (q) => {
      const prodRow = extractReturningRows<{ total_products: number }>(
        await q(
          `SELECT COUNT(*)::int AS "total_products"
           FROM "store_products"
           WHERE "gym_id" = $1::uuid
             AND ($2::uuid IS NULL OR "branch_id" = $2::uuid)
             AND "is_active" = true
             AND "deleted_at" IS NULL`,
          [input.gymId, input.branchId ?? null],
        ),
      )[0];

      const ordRow = extractReturningRows<{ total_orders: number; total_revenue_minor: string; currency_code: string | null; currency_count: number }>(
        await q(
          `SELECT
             COUNT(*)::int AS "total_orders",
             COALESCE(SUM(so."total_minor"), 0)::bigint::text AS "total_revenue_minor",
             MAX(so."currency") AS "currency_code",
             COUNT(DISTINCT so."currency")::int AS "currency_count"
           FROM "store_orders" so
           WHERE so."gym_id" = $1::uuid
             AND ($2::uuid IS NULL OR so."branch_id" = $2::uuid)
             AND so."deleted_at" IS NULL
             AND so."status" = 'PAID'::"store_orders_status_enum"
             AND (so."created_at" AT TIME ZONE $5)::date BETWEEN $3::date AND $4::date
             AND ($6::text IS NULL OR so."order_number" ILIKE $6 ESCAPE '\\'
                  OR EXISTS (
                    SELECT 1 FROM "store_order_items" soi
                    JOIN "store_products" sp ON sp."id" = soi."product_id" AND sp."gym_id" = $1::uuid
                    WHERE soi."order_id" = so."id" AND soi."gym_id" = $1::uuid AND soi."deleted_at" IS NULL
                      AND sp."name" ILIKE $6 ESCAPE '\\'
                  ))`,
          [input.gymId, input.branchId ?? null, input.window.startDate, input.window.endDate, input.window.timezone, input.ilikeSearch ?? null],
        ),
      )[0];

      const hasMixedCurrencies = Number(ordRow?.currency_count ?? 0) > 1;

      const lowRaw = extractReturningRows<Record<string, unknown>>(
        await q(
          `SELECT "id", "sku", "name", "category", "price_minor"::bigint::text AS "price_minor", "currency" AS "currency_code", "stock_qty", "is_active"
           FROM "store_products"
           WHERE "gym_id" = $1::uuid
             AND ($2::uuid IS NULL OR "branch_id" = $2::uuid)
             AND "is_active" = true
             AND "deleted_at" IS NULL
             AND "stock_qty" <= $3::int
           ORDER BY "stock_qty" ASC, "name" ASC`,
          [input.gymId, input.branchId ?? null, SALES_STORE_DEFAULTS.LOW_STOCK_THRESHOLD],
        ),
      );
      const lowStockProducts: SalesStoreProductRawRow[] = lowRaw.map((p) => ({
        id: String(p['id'] ?? ''),
        sku: String(p['sku'] ?? ''),
        name: String(p['name'] ?? ''),
        category: String(p['category'] || 'GENERAL'),
        priceMinor: String(p['price_minor'] ?? '0'),
        currencyCode: String(p['currency_code'] ?? SALES_STORE_DEFAULTS.CURRENCY),
        stockQty: Number(p['stock_qty'] ?? 0),
        isActive: Boolean(p['is_active']),
      }));

      return {
        totalProducts: Number(prodRow?.total_products ?? 0),
        totalOrders: Number(ordRow?.total_orders ?? 0),
        totalRevenueMinor: hasMixedCurrencies ? '0' : String(ordRow?.total_revenue_minor ?? '0'),
        currencyCode: hasMixedCurrencies ? null : (ordRow?.currency_code ?? lowStockProducts[0]?.currencyCode ?? null),
        hasMixedCurrencies,
        lowStockProducts,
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
