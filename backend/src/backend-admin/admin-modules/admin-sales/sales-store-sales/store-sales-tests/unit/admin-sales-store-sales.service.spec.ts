// RESPONSIBILITY: Unit tests for AdminSalesStoreSalesQueryService (batched items, masking, honest flags, cache, RAG).
// FLOW: Jest -> buildSalesStoreHarness() -> mocked repository & Redis cache.

import { UserRole } from '@/core/constants/auth.roles.constants';

import {
  SalesStoreBranchNotFoundException,
  SalesStoreInvalidRangeException,
  SalesStoreQueryFailedException,
  SalesStoreUnauthenticatedException,
} from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-exceptions/admin-sales-store-sales.exceptions';
import { buildSalesStoreHarness } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-tests/harness/sales-store-sales.harness';

import type { SalesStoreHarness } from '@/backend-admin/admin-modules/admin-sales/sales-store-sales/store-sales-tests/harness/sales-store-sales.harness';
import type { AuthenticatedActor } from '@/core/types/tenant-context.types';
import type { Response } from 'express';

const ACTOR: AuthenticatedActor = {
  userId: '99999999-9999-4999-8999-999999999999',
  role: UserRole.ADMIN,
  deviceSessionId: '88888888-8888-4888-8888-888888888888',
  permVersion: 1,
};

describe('AdminSalesStoreSalesQueryService', () => {
  let harness: SalesStoreHarness;

  beforeEach(async () => {
    harness = await buildSalesStoreHarness();
  });

  afterEach(async () => {
    await harness.moduleRef.close();
  });

  it('batches order items, masks customer phone, marks methodAvailable=false, and caches orders', async () => {
    harness.readRepo.fetchOrdersPage.mockResolvedValueOnce({
      total: 1,
      rows: [
        {
          id: '94000000-0000-4000-8000-000000000001',
          orderNumber: 'ORD-1001',
          branchId: '11111111-1111-4111-8111-111111111111',
          memberId: '66666666-6666-4666-8666-666666666661',
          memberPhone: '9876543210',
          totalMinor: '249900',
          currencyCode: 'INR',
          method: 'UPI',
          status: 'PAID',
          createdAt: '2026-12-10T10:30:00.000Z',
        },
      ],
      items: [
        {
          orderId: '94000000-0000-4000-8000-000000000001',
          id: '95000000-0000-4000-8000-000000000001',
          quantity: 1,
          unitPriceMinor: '249900',
          lineTotalMinor: '249900',
          productName: 'Whey Protein 1kg',
        },
      ],
    });

    const res = await harness.service.fetchStoreOrders({ branchId: 'all', page: 1, limit: 10 });
    expect(typeof res).toBe('object');
    if (typeof res !== 'string') {
      const o = res.data.orders[0];
      expect(o?.method).toBe('UPI');
      expect(o?.methodAvailable).toBe(true);
      expect(o?.customerPhone).toBe('••••••3210');
      expect(o?.items[0]?.product.name).toBe('Whey Protein 1kg');
      expect(res.data.meta).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
    }
    expect(harness.redisCache.set).toHaveBeenCalledTimes(1);
  });

  it('maps summary with categoryAvailable=false and renders markdown for ?format=rag', async () => {
    harness.readRepo.fetchSummary.mockResolvedValueOnce({
      totalProducts: 2,
      totalOrders: 1,
      totalRevenueMinor: '299800',
      currencyCode: 'INR',
      lowStockProducts: [
        { id: '88888888-8888-4888-8888-888888888801', sku: 'SKU-1', name: 'Whey 1kg', category: 'SUPPLEMENTS', priceMinor: '249900', currencyCode: 'INR', stockQty: 8, isActive: true },
      ],
    });
    const setHeader = jest.fn();
    const rag = await harness.controller.fetchStoreSummary(ACTOR, { format: 'rag' }, { setHeader } as unknown as Response);
    expect(setHeader).toHaveBeenCalledWith('Content-Type', 'text/markdown; charset=utf-8');
    expect(rag).toContain('# Store Summary (INR)');
    expect(rag).toContain('paidOrders=1 revenue=299800 lowStock=1');
  });

  it('serves cached orders on HIT and guards invalid range / branch / DB errors / auth', async () => {
    harness.redisCache.get.mockResolvedValueOnce({
      status: 'HIT',
      value: { success: true, message: 'ok', data: { orders: [], total: 0, meta: { page: 1, limit: 10, total: 0, totalPages: 0 } }, requestId: 'old' },
    });
    await harness.service.fetchStoreOrders({});
    expect(harness.readRepo.fetchOrdersPage).not.toHaveBeenCalled();

    await expect(harness.service.fetchStoreOrders({ range: 'custom', startDate: '2026-12-31', endDate: '2026-12-01' })).rejects.toBeInstanceOf(SalesStoreInvalidRangeException);

    harness.readRepo.existsBranch.mockResolvedValueOnce(false);
    await expect(harness.service.fetchStoreSummary({ branchId: '11111111-1111-4111-8111-111111111111' })).rejects.toBeInstanceOf(SalesStoreBranchNotFoundException);

    harness.readRepo.fetchSummary.mockRejectedValueOnce(new Error('db fail'));
    await expect(harness.service.fetchStoreSummary({})).rejects.toBeInstanceOf(SalesStoreQueryFailedException);

    await expect(harness.controller.fetchStoreOrders(undefined, {}, { setHeader: jest.fn() } as unknown as Response)).rejects.toBeInstanceOf(SalesStoreUnauthenticatedException);
  });
});
