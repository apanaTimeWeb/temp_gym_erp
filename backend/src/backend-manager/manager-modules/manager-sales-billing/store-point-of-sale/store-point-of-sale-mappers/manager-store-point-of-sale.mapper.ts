// RESPONSIBILITY: Pure domain -> wire response mapper for POS order creation matching FE `orderSchema` (Rules 34, 82A, 109).
// FLOW: Orchestrator -> toStorePosOrderWire() -> ApiSuccess<StorePosOrderWire>.

import type {
  StorePosInsertedLine,
  StorePosInsertedOrder,
  StorePosOrderWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-point-of-sale/store-point-of-sale-types/manager-store-point-of-sale.types';

function toSafeIso(value: Date): string {
  return Number.isNaN(value.getTime()) ? new Date(0).toISOString() : value.toISOString();
}

/** Maps inserted order header and line items into FE `orderSchema`-compatible wire response. */
export function toStorePosOrderWire(
  order: StorePosInsertedOrder,
  lines: StorePosInsertedLine[],
): StorePosOrderWire {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    total: order.totalMinor,
    currency: order.currency,
    method: order.method,
    status: order.status,
    returnStatus: order.returnStatus,
    createdAt: toSafeIso(order.createdAt),
    gstAmount: order.gstAmountMinor,
    ...(order.notes !== null ? { notes: order.notes } : {}),
    ...(order.memberId !== null ? { customerId: order.memberId } : {}),
    items: lines.map((line) => ({
      id: line.id,
      qty: line.qty,
      price: line.unitPriceMinor,
      product: {
        name: line.productName,
        ...(line.productUnit !== null ? { unit: line.productUnit } : {}),
      },
    })),
  };
}
