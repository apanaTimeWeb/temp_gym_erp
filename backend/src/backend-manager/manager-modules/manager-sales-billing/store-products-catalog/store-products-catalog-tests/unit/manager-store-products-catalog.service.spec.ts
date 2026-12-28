// RESPONSIBILITY: Behavioral unit tests for store-products-catalog queries, CRUD, SKU conflict, HTTPS URL check & cache bump (Rules 39, 41, 103, 106, 109).
// FLOW: Jest -> createStoreProductsCatalogHarness() -> verifies list/summary/create/update/delete & 400/404/409/500 paths.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  StoreProductDuplicateSkuException,
  StoreProductInvalidIdException,
  StoreProductInvalidImageUrlException,
  StoreProductNotFoundException,
  StoreProductQueryFailedException,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-exceptions/manager-store-products-catalog.exceptions';
import { createStoreProductsCatalogHarness } from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-tests/harness/store-products-catalog.harness';
import {
  buildSeededProductEntity,
  HARNESS_ACTOR_ID,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_PRODUCT_ID,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-products-catalog/store-products-catalog-tests/harness/store-products-catalog.seed';

import type { AuthenticatedActor } from '@/core/types/tenant-context.types';

const ACTOR: AuthenticatedActor = {
  userId: HARNESS_ACTOR_ID,
  role: UserRole.MANAGER,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

const IDEM_KEY = '99999999-9999-4999-8999-999999999999';

describe('ManagerStoreProductsCatalog', () => {
  it('lists paginated products wrapped in { products, total } with minor units and propagates DB errors', async () => {
    const h = await createStoreProductsCatalogHarness();
    h.readRepo.findPaginated.mockResolvedValueOnce({
      entities: [buildSeededProductEntity()],
      total: 1,
    });

    const res = await h.queryService.findAllProducts({ page: 1, limit: 10, format: 'json' });
    expect(h.readRepo.findPaginated).toHaveBeenCalledWith(
      expect.objectContaining({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID }),
    );
    expect(res.data.total).toBe(1);
    expect(res.data.products[0]?.price).toBe(450000);
    expect(res.data.products[0]?.currency).toBe('INR');

    h.readRepo.findPaginated.mockRejectedValueOnce(new Error('PG timeout'));
    await expect(
      h.queryService.findAllProducts({ page: 1, limit: 10, format: 'json' }),
    ).rejects.toThrow(StoreProductQueryFailedException);
  });

  it('computes store summary combining catalog counts and settled PAID order metrics', async () => {
    const h = await createStoreProductsCatalogHarness();
    h.readRepo.fetchCatalogSummary.mockResolvedValueOnce({
      totalProducts: 3,
      lowStockProducts: [buildSeededProductEntity({ stockQty: 4 })],
    });
    h.readRepo.fetchSettledOrderMetrics.mockResolvedValueOnce({
      totalOrders: 15,
      totalRevenueMinor: 2500000,
    });

    const summary = await h.queryService.fetchStoreSummary();
    expect(summary.totalProducts).toBe(3);
    expect(summary.totalOrders).toBe(15);
    expect(summary.totalRevenue).toBe(2500000);
    expect(summary.lowStockProducts).toHaveLength(1);
    expect(summary.currency).toBe('INR');
  });

  it('rejects malformed UUIDs and missing products cleanly with 400 and 404', async () => {
    const h = await createStoreProductsCatalogHarness();
    await expect(h.queryService.findProductByIdOrThrow('invalid')).rejects.toThrow(
      StoreProductInvalidIdException,
    );
    h.readRepo.findById.mockResolvedValueOnce(null);
    await expect(h.queryService.findProductByIdOrThrow(HARNESS_PRODUCT_ID)).rejects.toThrow(
      StoreProductNotFoundException,
    );
  });

  it('creates product atomically, blocks non-HTTPS image URLs, and maps PG 23505 SKU collision to 409', async () => {
    const h = await createStoreProductsCatalogHarness();
    await expect(
      h.orchestrator.createProduct(
        ACTOR,
        {
          name: 'Shaker',
          category: 'Accessories',
          price: 30000,
          imageUrl: 'http://insecure.example.com/a.png',
        },
        IDEM_KEY,
      ),
    ).rejects.toThrow(StoreProductInvalidImageUrlException);

    h.writeRepo.insertProduct.mockRejectedValueOnce({ code: '23505' });
    await expect(
      h.orchestrator.createProduct(
        ACTOR,
        { name: 'Whey', category: 'Supplements', price: 450000, sku: 'SUP-WHEY-001' },
        IDEM_KEY,
      ),
    ).rejects.toThrow(StoreProductDuplicateSkuException);

    h.writeRepo.insertProduct.mockResolvedValueOnce(HARNESS_PRODUCT_ID);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededProductEntity());
    const res = await h.orchestrator.createProduct(
      ACTOR,
      { name: 'Whey Protein (2kg)', category: 'Supplements', price: 450000, stock: 25 },
      IDEM_KEY,
    );
    expect(res.statusCode).toBe(HttpStatus.CREATED);
    expect(h.writeRepo.recordEventAndAudit).toHaveBeenCalled();
    expect(h.redisCache.set).toHaveBeenCalled();
  });

  it('updates stock/isActive=false safely and soft-deletes with afterCommit cache invalidation', async () => {
    const h = await createStoreProductsCatalogHarness();
    const existing = buildSeededProductEntity();
    h.writeRepo.lockActiveById.mockResolvedValueOnce(existing);
    h.writeRepo.updateProductById.mockResolvedValueOnce(1);
    h.readRepo.findById.mockResolvedValueOnce(buildSeededProductEntity({ isActive: false, stockQty: 0 }));

    const upd = await h.orchestrator.updateProduct(
      ACTOR,
      HARNESS_PRODUCT_ID,
      { isActive: false, stock: 0 },
      IDEM_KEY,
    );
    expect(upd.statusCode).toBe(HttpStatus.OK);
    expect(upd.body.data.isActive).toBe(false);
    expect(upd.body.data.stock).toBe(0);

    h.writeRepo.lockActiveById.mockResolvedValueOnce(existing);
    h.writeRepo.softDeleteById.mockResolvedValueOnce(1);
    const del = await h.orchestrator.deleteProduct(ACTOR, HARNESS_PRODUCT_ID, IDEM_KEY);
    expect(del.statusCode).toBe(HttpStatus.OK);
    expect(del.body.data).toEqual({ id: HARNESS_PRODUCT_ID });
    expect(h.redisCache.set).toHaveBeenCalledTimes(2);
  });
});
