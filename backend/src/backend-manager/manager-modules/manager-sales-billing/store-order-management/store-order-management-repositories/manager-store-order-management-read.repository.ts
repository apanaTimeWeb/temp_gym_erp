// RESPONSIBILITY: Branch-scoped read SQL repository for TENANT_DB.store_orders and store_order_items (Rules 7, 39A, 56, 89).
// FLOW: QueryService -> ReadRepo -> TenantDataSourceManagerService -> TENANT_DB (zero N+1 batched item fetch).

import { Injectable } from '@nestjs/common';

import { TenantDataSourceManagerService } from '@/infrastructure/database/tenant-datasource-manager.service';

import { resolveOrderSortSql } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-domain/manager-store-order-management.domain';

import type {
  StoreOrderHeaderRow,
  StoreOrderItemJoinedRow,
  StoreOrderListFilter,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-types/manager-store-order-management.types';

const SELECT_ORDER_COLUMNS = `
  o."id", o."gym_id", o."branch_id", o."member_id", o."order_number",
  o."total_minor", o."gst_amount_minor", o."currency", o."method",
  o."notes", o."status", o."return_status", o."created_at", o."updated_at"
`;

/** Parameterized read repository enforcing gymId + branchId + soft-delete predicates on every query. */
@Injectable()
export class ManagerStoreOrderManagementReadRepository {
  constructor(private readonly tenantDbManager: TenantDataSourceManagerService) {}

  /** Fetches paginated order headers plus batched line items (prevents N+1 queries). */
  async findPaginatedWithItems(filter: StoreOrderListFilter): Promise<{
    orders: StoreOrderHeaderRow[];
    itemsByOrderId: Map<string, StoreOrderItemJoinedRow[]>;
    total: number;
  }> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const clauses: string[] = [
      'o."gym_id" = $1::uuid',
      'o."branch_id" = $2::uuid',
      'o."deleted_at" IS NULL',
    ];
    const params: unknown[] = [filter.gymId, filter.branchId];

    if (filter.method) {
      params.push(filter.method);
      clauses.push(`o."method" = $${params.length}`);
    }
    if (filter.status) {
      params.push(filter.status);
      clauses.push(`o."status" = $${params.length}::store_orders_status_enum`);
    }
    if (filter.startDate) {
      params.push(filter.startDate);
      clauses.push(`(o."created_at" AT TIME ZONE 'UTC')::date >= $${params.length}::date`);
    }
    if (filter.endDate) {
      params.push(filter.endDate);
      clauses.push(`(o."created_at" AT TIME ZONE 'UTC')::date <= $${params.length}::date`);
    }
    if (filter.search && filter.search.trim().length > 0) {
      params.push(`%${filter.search.trim()}%`);
      const idx = params.length;
      clauses.push(
        `(o."order_number" ILIKE $${idx} OR o."id"::text ILIKE $${idx} OR EXISTS (
           SELECT 1 FROM "store_order_items" si
           INNER JOIN "store_products" sp ON sp."id" = si."product_id" AND sp."gym_id" = si."gym_id"
           WHERE si."order_id" = o."id" AND si."gym_id" = o."gym_id" AND si."deleted_at" IS NULL AND sp."name" ILIKE $${idx}
         ))`,
      );
    }

    const whereSql = clauses.join(' AND ');
    const countRows: Array<{ total: string }> = await ds.query(
      `SELECT COUNT(*)::text AS "total" FROM "store_orders" o WHERE ${whereSql}`,
      params,
    );
    const total = Number(countRows[0]?.total ?? 0);

    const sortDir = resolveOrderSortSql(filter.sortOrder);
    const offset = (filter.page - 1) * filter.limit;
    const orders: StoreOrderHeaderRow[] = await ds.query(
      `SELECT ${SELECT_ORDER_COLUMNS}
       FROM "store_orders" o
       WHERE ${whereSql}
       ORDER BY o."created_at" ${sortDir}, o."id" ${sortDir}
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, filter.limit, offset],
    );

    const itemsByOrderId = await this.fetchItemsForOrders(
      filter.gymId,
      filter.branchId,
      orders.map((order) => order.id),
    );
    return { orders, itemsByOrderId, total };
  }

  /** Fetches a single order header plus its line items inside caller branch scope. */
  async findByIdWithItems(
    gymId: string,
    branchId: string,
    id: string,
  ): Promise<{ order: StoreOrderHeaderRow; items: StoreOrderItemJoinedRow[] } | null> {
    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows: StoreOrderHeaderRow[] = await ds.query(
      `SELECT ${SELECT_ORDER_COLUMNS}
       FROM "store_orders" o
       WHERE o."gym_id" = $1::uuid AND o."branch_id" = $2::uuid AND o."id" = $3::uuid AND o."deleted_at" IS NULL
       LIMIT 1`,
      [gymId, branchId, id],
    );
    const order = rows[0];
    if (!order) return null;
    const map = await this.fetchItemsForOrders(gymId, branchId, [order.id]);
    return { order, items: map.get(order.id) ?? [] };
  }

  /** Batched read-only join loading line items + product labels for a page of orders (zero N+1). */
  private async fetchItemsForOrders(
    gymId: string,
    branchId: string,
    orderIds: string[],
  ): Promise<Map<string, StoreOrderItemJoinedRow[]>> {
    const map = new Map<string, StoreOrderItemJoinedRow[]>();
    if (orderIds.length === 0) return map;

    const ds = await this.tenantDbManager.getCurrentTenantDataSource();
    const rows: StoreOrderItemJoinedRow[] = await ds.query(
      `SELECT
         i."id", i."order_id", i."product_id", i."quantity",
         i."unit_price_minor", i."line_total_minor",
         p."name" AS "product_name", p."unit" AS "product_unit"
       FROM "store_order_items" i
       LEFT JOIN "store_products" p ON p."id" = i."product_id" AND p."gym_id" = i."gym_id"
       WHERE i."gym_id" = $1::uuid AND i."branch_id" = $2::uuid
         AND i."order_id" = ANY($3::uuid[])
         AND i."deleted_at" IS NULL
       ORDER BY i."created_at" ASC, i."id" ASC`,
      [gymId, branchId, orderIds],
    );
    for (const row of rows) {
      const bucket = map.get(row.order_id);
      if (bucket) bucket.push(row);
      else map.set(row.order_id, [row]);
    }
    return map;
  }
}
