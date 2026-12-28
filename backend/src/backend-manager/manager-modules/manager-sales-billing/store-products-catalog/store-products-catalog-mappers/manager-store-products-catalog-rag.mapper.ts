// RESPONSIBILITY: Local markdown RAG mappers for ?format=rag projections (Rule 117).
// FLOW: QueryController @RagResponse -> ResponseInterceptor -> text/markdown; charset=utf-8.

import type {
  StoreProductWire,
  StoreSummaryWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-types/manager-store-products-catalog.types';

/** Renders product catalog list as a concise markdown table. */
export function mapStoreProductsListToRag(payload: {
  readonly products: StoreProductWire[];
  readonly total: number;
}): string {
  if (payload.products.length === 0) return '# Store Products\nNo products found.';
  const header = '| SKU | Name | Category | Price (minor) | Stock | Active |';
  const divider = '|---|---|---|---|---|---|';
  const rows = payload.products.map(
    (p) =>
      `| ${p.sku} | ${p.name} | ${p.category} | ${p.price} ${p.currency} | ${p.stock} | ${p.isActive ? 'Yes' : 'No'} |`,
  );
  return [`# Store Products (${payload.total})`, header, divider, ...rows].join('\n');
}

/** Renders a single product detail record as markdown. */
export function mapStoreProductDetailToRag(p: StoreProductWire): string {
  return [
    `# Product ${p.name} (${p.sku})`,
    `- Category: ${p.category}`,
    `- Price (minor ${p.currency}): ${p.price}`,
    `- Stock: ${p.stock} (reorder threshold: ${p.reorderThreshold})`,
    `- Active: ${p.isActive ? 'Yes' : 'No'}`,
    ...(p.unit ? [`- Unit: ${p.unit}`] : []),
    ...(p.costPrice !== undefined ? [`- Cost Price (minor ${p.currency}): ${p.costPrice}`] : []),
  ].join('\n');
}

/** Renders store summary KPIs as markdown bullets. */
export function mapStoreSummaryToRag(s: StoreSummaryWire): string {
  return [
    '# Store Summary',
    `- Total Products: ${s.totalProducts}`,
    `- Total Settled Orders: ${s.totalOrders}`,
    `- Total Revenue (minor ${s.currency}): ${s.totalRevenue}`,
    `- Low Stock Products: ${s.lowStockProducts.length}`,
  ].join('\n');
}
