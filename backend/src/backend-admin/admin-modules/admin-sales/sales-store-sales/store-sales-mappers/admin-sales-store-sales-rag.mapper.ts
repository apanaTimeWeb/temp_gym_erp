// RESPONSIBILITY: Local self-contained PII-masked Markdown RAG projection mapper for sales-store-sales (?format=rag).
// FLOW: QueryService -> formatStoreOrdersAsRag() / formatStoreSummaryAsRag() -> text/markdown response.

import type {
  SalesStoreOrdersDataView,
  SalesStoreSummaryView,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-types/admin-sales-store-sales.types';

export function formatStoreOrdersAsRag(data: SalesStoreOrdersDataView): string {
  return [
    `# Store Orders (${data.orders.length} of ${data.total}, page ${data.meta.page}/${Math.max(1, data.meta.totalPages)})`,
    '',
    ...data.orders.map(
      (o) => `- ${o.orderNumber}: status=${o.status} total=${o.totalMinor} ${o.currencyCode} items=${o.items.length}`,
    ),
  ].join('\n');
}

export function formatStoreSummaryAsRag(summary: SalesStoreSummaryView): string {
  return [
    `# Store Summary (${summary.hasMixedCurrencies ? 'MIXED_CURRENCIES' : (summary.currencyCode ?? 'N/A')})`,
    `products=${summary.totalProducts} paidOrders=${summary.totalOrders} revenue=${summary.hasMixedCurrencies ? 'OMITTED_MIXED' : summary.totalRevenueMinor} lowStock=${summary.lowStockProducts.length}`,
    ...summary.lowStockProducts.map((p) => `- ${p.name} (${p.sku}): stock=${p.stock} price=${p.priceMinor} ${p.currencyCode}`),
  ].join('\n');
}
