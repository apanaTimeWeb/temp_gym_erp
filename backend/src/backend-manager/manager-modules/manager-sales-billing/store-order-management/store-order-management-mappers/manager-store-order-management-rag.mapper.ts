// RESPONSIBILITY: Local markdown RAG mappers for ?format=rag order-history projections (Rule 117).
// FLOW: QueryController @RagResponse -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type { StoreOrderWire } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-types/manager-store-order-management.types';

/** Renders order-history list as a concise markdown table. */
export function mapStoreOrdersListToRag(payload: {
  readonly orders: StoreOrderWire[];
  readonly total: number;
}): string {
  if (payload.orders.length === 0) return '# Store Orders\nNo orders found.';
  const header = '| Order # | Date | Method | Status | Return | Total (minor) | Items |';
  const divider = '|---|---|---|---|---|---|---|';
  const rows = payload.orders.map((o) => {
    const itemSummary = o.items.map((i) => `${i.qty}x ${i.product.name}`).join(', ') || '—';
    return `| ${o.orderNumber} | ${o.createdAt.slice(0, 10)} | ${o.method} | ${o.status} | ${o.returnStatus} | ${o.total} ${o.currency} | ${itemSummary} |`;
  });
  return [`# Store Orders (${payload.total})`, header, divider, ...rows].join('\n');
}

/** Renders a single store order detail record as markdown. */
export function mapStoreOrderDetailToRag(o: StoreOrderWire): string {
  const lines = [
    `# Order ${o.orderNumber}`,
    `- ID: ${o.id}`,
    `- Created At: ${o.createdAt}`,
    `- Method: ${o.method}`,
    `- Status: ${o.status} (Return: ${o.returnStatus})`,
    `- Total (minor ${o.currency}): ${o.total} (GST: ${o.gstAmount})`,
  ];
  if (o.items.length > 0) {
    lines.push('## Items');
    for (const item of o.items) {
      const unitLabel = item.product.unit ? ` (${item.product.unit})` : '';
      lines.push(`- ${item.qty} x ${item.product.name}${unitLabel} @ ${item.price} ${o.currency}`);
    }
  }
  return lines.join('\n');
}
