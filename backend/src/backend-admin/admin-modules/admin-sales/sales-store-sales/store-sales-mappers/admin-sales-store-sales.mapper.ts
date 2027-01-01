// RESPONSIBILITY: Pure BigInt mapper transforming TENANT_DB store rows into honest FE contract + Rule 35/109 fields.
// FLOW: QueryService -> mapSalesStoreOrders() / mapSalesStoreSummary() -> JSON or RAG mapper.

import { SALES_STORE_DEFAULTS } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-constants/admin-sales-store-sales.constants';
import { maskPhone } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-domain/admin-sales-store-sales.domain';

import type {
  SalesStoreOrderItemRawRow,
  SalesStoreOrderItemView,
  SalesStoreOrderRawRow,
  SalesStoreOrdersDataView,
  SalesStoreOrderView,
  SalesStoreSummaryRaw,
  SalesStoreSummaryView,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-types/admin-sales-store-sales.types';

function toBigIntSafe(raw: string | undefined | null): bigint {
  try {
    const v = BigInt(raw ?? '0');
    return v < 0n ? 0n : v;
  } catch {
    return 0n;
  }
}

function toSafeInt(val: bigint): number {
  const max = BigInt(Number.MAX_SAFE_INTEGER);
  return Number(val > max ? max : val);
}

/** Maps paginated store orders and batched line items (zero N+1; masked phone; real store_orders.method). */
export function mapSalesStoreOrders(
  rows: readonly SalesStoreOrderRawRow[],
  items: readonly SalesStoreOrderItemRawRow[],
  total: number,
  page: number,
  limit: number,
): SalesStoreOrdersDataView {
  const byOrder = new Map<string, SalesStoreOrderItemView[]>();
  for (const item of items) {
    const unit = toBigIntSafe(item.unitPriceMinor);
    const line = toBigIntSafe(item.lineTotalMinor);
    const list = byOrder.get(item.orderId) ?? [];
    list.push({
      id: item.id,
      qty: Math.max(0, Number(item.quantity ?? 0)),
      price: toSafeInt(unit),
      priceMinor: unit.toString(),
      lineTotalMinor: line.toString(),
      product: { name: item.productName },
    });
    byOrder.set(item.orderId, list);
  }

  const safeTotal = Math.max(0, total);
  const orders: SalesStoreOrderView[] = rows.map((r) => {
    const tot = toBigIntSafe(r.totalMinor);
    const maskedPhone = maskPhone(r.memberPhone);
    return {
      id: r.id,
      orderNumber: r.orderNumber,
      total: toSafeInt(tot),
      totalMinor: tot.toString(),
      currencyCode: r.currencyCode || SALES_STORE_DEFAULTS.CURRENCY,
      method: r.method ? r.method.toUpperCase() : 'UNSPECIFIED',
      methodAvailable: Boolean(r.method),
      status: (r.status || 'PENDING').toUpperCase(),
      branchId: r.branchId,
      ...(r.memberId ? { customerId: r.memberId } : {}),
      ...(maskedPhone ? { customerPhone: maskedPhone } : {}),
      createdAt: r.createdAt,
      items: byOrder.get(r.id) ?? [],
    };
  });

  return {
    orders,
    total: safeTotal,
    meta: { page, limit, total: safeTotal, totalPages: Math.ceil(safeTotal / Math.max(1, limit)) },
  };
}

/** Maps store summary metrics and low-stock products (real store_products.category). */
export function mapSalesStoreSummary(raw: SalesStoreSummaryRaw): SalesStoreSummaryView {
  const rev = raw.hasMixedCurrencies ? 0n : toBigIntSafe(raw.totalRevenueMinor);
  return {
    ...(raw.hasMixedCurrencies ? { hasMixedCurrencies: true } : { currencyCode: raw.currencyCode || SALES_STORE_DEFAULTS.CURRENCY }),
    totalProducts: Math.max(0, Number(raw.totalProducts ?? 0)),
    totalOrders: Math.max(0, Number(raw.totalOrders ?? 0)),
    totalRevenue: toSafeInt(rev),
    totalRevenueMinor: rev.toString(),
    lowStockProducts: raw.lowStockProducts.map((p) => {
      const price = toBigIntSafe(p.priceMinor);
      return {
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category || 'GENERAL',
        categoryAvailable: true,
        price: toSafeInt(price),
        priceMinor: price.toString(),
        currencyCode: p.currencyCode || SALES_STORE_DEFAULTS.CURRENCY,
        stock: Math.max(0, Number(p.stockQty ?? 0)),
        isActive: Boolean(p.isActive),
      };
    }),
  };
}
