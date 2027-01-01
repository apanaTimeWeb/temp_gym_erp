// RESPONSIBILITY: Contract tests for 8-state scenarios, sort allowlist, HTTPS URL guard & RAG markdown (Rules 89, 109, 117).
// FLOW: Jest -> asserts offline invariants without requiring live PostgreSQL or Redis.

import {
  escapeProductLikePattern,
  isSafeProductImageUrl,
  resolveProductSku,
  resolveSafeSortColumn,
  resolveSafeSortProperty,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-domain/manager-store-products-catalog.domain';
import {
  mapStoreProductDetailToRag,
  mapStoreProductsListToRag,
  mapStoreSummaryToRag,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-mappers/manager-store-products-catalog-rag.mapper';
import {
  toStoreProductDomain,
  toStoreProductWire,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-mappers/manager-store-products-catalog.mapper';
import { STORE_PRODUCT_MOCK_SCENARIOS } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-tests/fixtures/manager-store-products-catalog-mock-scenarios';
import { buildSeededProductEntity } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-tests/harness/store-products-catalog.seed';

describe('ManagerStoreProductsCatalog Contracts', () => {
  it('exposes all 8 canonical mock scenarios', () => {
    expect(Object.keys(STORE_PRODUCT_MOCK_SCENARIOS).sort()).toEqual([
      'ACTIVE',
      'EMPTY',
      'FORBIDDEN',
      'NOT_FOUND',
      'SERVER_500',
      'TIMEOUT',
      'UNAUTHORIZED',
      'VALIDATION_ERROR',
    ]);
  });

  it('normalizes SKU, enforces HTTPS URLs, and maps allowlisted SQL sort columns', () => {
    expect(resolveProductSku(' sup whey 01 ')).toBe('SUP-WHEY-01');
    expect(escapeProductLikePattern('100%_off\\x')).toBe('100\\%\\_off\\\\x');
    expect(resolveProductSku(undefined)).toMatch(/^SKU-[A-F0-9]{8}$/);
    expect(isSafeProductImageUrl('https://cdn.example.com/item.webp')).toBe(true);
    expect(isSafeProductImageUrl('http://cdn.example.com/item.webp')).toBe(false);
    expect(isSafeProductImageUrl('javascript:alert(1)')).toBe(false);
    expect(resolveSafeSortColumn('price')).toBe('"price_minor"');
    expect(resolveSafeSortColumn('stock')).toBe('"stock_qty"');
    expect(resolveSafeSortProperty('price')).toBe('priceMinor');
    expect(resolveSafeSortProperty('stock')).toBe('stockQty');
    expect(resolveSafeSortProperty('name')).toBe('name');
    expect(resolveSafeSortProperty('createdAt')).toBe('createdAt');
  });

  it('projects minor-unit entity to wire & renders RAG markdown cleanly', () => {
    const wire = toStoreProductWire(toStoreProductDomain(buildSeededProductEntity()));
    expect(wire.price).toBe(450000);
    expect(wire.costPrice).toBe(380000);
    expect(wire.currency).toBe('INR');

    expect(mapStoreProductsListToRag({ products: [wire], total: 1 })).toContain('SUP-WHEY-001');
    expect(mapStoreProductDetailToRag(wire)).toContain('450000');
    expect(
      mapStoreSummaryToRag({
        totalProducts: 1,
        totalOrders: 2,
        totalRevenue: 900000,
        lowStockProducts: [],
        currency: 'INR',
      }),
    ).toContain('900000');
  });
});
