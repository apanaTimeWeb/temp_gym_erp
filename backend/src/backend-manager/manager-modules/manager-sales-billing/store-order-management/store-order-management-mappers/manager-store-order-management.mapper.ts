// RESPONSIBILITY: Pure SQL row -> domain -> wire mappers for store-order-management (Rules 34, 82A, 95, 109).
// FLOW: ReadRepo -> toStoreOrderDomain() -> toStoreOrderWire() -> ResponseInterceptor.

import { STORE_ORDER_UNSPECIFIED_METHOD } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-constants/manager-store-order-management.constants';

import type {
  StoreOrderDomain,
  StoreOrderHeaderRow,
  StoreOrderItemDomain,
  StoreOrderItemJoinedRow,
  StoreOrderWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-types/manager-store-order-management.types';

function toDate(value: Date | string): Date {
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date(0) : parsed;
}

function toSafeIso(value: Date): string {
  return Number.isNaN(value.getTime()) ? new Date(0).toISOString() : value.toISOString();
}

/** Converts a joined order line-item SQL row into a framework-free domain object. */
export function toStoreOrderItemDomain(row: StoreOrderItemJoinedRow): StoreOrderItemDomain {
  return {
    id: row.id,
    productId: row.product_id,
    qty: Number(row.quantity),
    unitPriceMinor: Number(row.unit_price_minor),
    lineTotalMinor: Number(row.line_total_minor),
    productName: row.product_name ?? 'Unknown Product',
    productUnit: row.product_unit,
  };
}

/** Converts an order header row + grouped items into a framework-free StoreOrderDomain object. */
export function toStoreOrderDomain(
  header: StoreOrderHeaderRow,
  items: StoreOrderItemJoinedRow[],
): StoreOrderDomain {
  return {
    id: header.id,
    gymId: header.gym_id,
    branchId: header.branch_id,
    memberId: header.member_id,
    orderNumber: header.order_number,
    totalMinor: Number(header.total_minor),
    gstAmountMinor: Number(header.gst_amount_minor),
    currency: header.currency,
    method: header.method,
    notes: header.notes,
    status: header.status,
    returnStatus: header.return_status,
    createdAt: toDate(header.created_at),
    updatedAt: toDate(header.updated_at),
    items: items.map(toStoreOrderItemDomain),
  };
}

/** Projects StoreOrderDomain into exact FE `orderSchema` wire contract (+ orderNumber & currency). */
export function toStoreOrderWire(domain: StoreOrderDomain): StoreOrderWire {
  return {
    id: domain.id,
    orderNumber: domain.orderNumber,
    total: domain.totalMinor,
    currency: domain.currency,
    method: domain.method ?? STORE_ORDER_UNSPECIFIED_METHOD,
    status: domain.status,
    returnStatus: domain.returnStatus,
    createdAt: toSafeIso(domain.createdAt),
    gstAmount: domain.gstAmountMinor,
    ...(domain.notes !== null ? { notes: domain.notes } : {}),
    ...(domain.memberId !== null ? { customerId: domain.memberId } : {}),
    items: domain.items.map((item) => ({
      id: item.id,
      qty: item.qty,
      price: item.unitPriceMinor,
      product: {
        name: item.productName,
        ...(item.productUnit !== null ? { unit: item.productUnit } : {}),
      },
    })),
  };
}
