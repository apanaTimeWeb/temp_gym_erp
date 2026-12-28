// RESPONSIBILITY: Behavioral unit tests for store-order-management list, detail, date bounds, legacy NULL method & DB error honesty (Rules 39, 109).
// FLOW: Jest -> createStoreOrderManagementHarness() -> verifies scoped queries & 400/404/500 paths.

import {
  StoreOrderInvalidDateRangeException,
  StoreOrderInvalidIdException,
  StoreOrderNotFoundException,
  StoreOrderQueryFailedException,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-exceptions/manager-store-order-management.exceptions';
import { createStoreOrderManagementHarness } from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-tests/harness/store-order-management.harness';
import {
  buildSeededOrderHeader,
  buildSeededOrderItem,
  HARNESS_BRANCH_ID,
  HARNESS_GYM_ID,
  HARNESS_ORDER_ID,
} from '@/backend-manager/manager-modules/manager-sales-billing/store-order-management/store-order-management-tests/harness/store-order-management.seed';

describe('ManagerStoreOrderManagement', () => {
  it('lists paginated orders wrapped in { orders, total } with batched items & ISO timestamps', async () => {
    const h = await createStoreOrderManagementHarness();
    const header = buildSeededOrderHeader();
    const itemsMap = new Map([[header.id, [buildSeededOrderItem()]]]);
    h.readRepo.findPaginatedWithItems.mockResolvedValueOnce({
      orders: [header],
      itemsByOrderId: itemsMap,
      total: 1,
    });

    const res = await h.queryService.findAllOrders({ page: 1, limit: 10, format: 'json' });
    expect(h.readRepo.findPaginatedWithItems).toHaveBeenCalledWith(
      expect.objectContaining({ gymId: HARNESS_GYM_ID, branchId: HARNESS_BRANCH_ID }),
    );
    expect(res.data.total).toBe(1);
    expect(res.data.orders[0]?.total).toBe(450000);
    expect(res.data.orders[0]?.currency).toBe('INR');
    expect(res.data.orders[0]?.createdAt).toBe('2026-12-01T10:00:00.000Z');
    expect(res.data.orders[0]?.items[0]?.product).toEqual({
      name: 'Whey Protein (2kg)',
      unit: 'Tub',
    });
    expect(res.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
      hasNextPage: false,
      hasPrevPage: false,
    });
  });

  it('rejects reversed date range with 400 and surfaces DB failures as 500 instead of empty list', async () => {
    const h = await createStoreOrderManagementHarness();
    await expect(
      h.queryService.findAllOrders({
        page: 1,
        limit: 10,
        startDate: '2026-12-31',
        endDate: '2026-12-01',
        format: 'json',
      }),
    ).rejects.toThrow(StoreOrderInvalidDateRangeException);

    h.readRepo.findPaginatedWithItems.mockRejectedValueOnce(new Error('PG connection lost'));
    await expect(
      h.queryService.findAllOrders({ page: 1, limit: 10, format: 'json' }),
    ).rejects.toThrow(StoreOrderQueryFailedException);
  });

  it('handles malformed UUID (400), absent order (404), and legacy NULL method honestly', async () => {
    const h = await createStoreOrderManagementHarness();
    await expect(h.queryService.findOrderByIdOrThrow('not-a-uuid')).rejects.toThrow(
      StoreOrderInvalidIdException,
    );

    h.readRepo.findByIdWithItems.mockResolvedValueOnce(null);
    await expect(h.queryService.findOrderByIdOrThrow(HARNESS_ORDER_ID)).rejects.toThrow(
      StoreOrderNotFoundException,
    );

    h.readRepo.findByIdWithItems.mockResolvedValueOnce({
      order: buildSeededOrderHeader({ method: null }),
      items: [],
    });
    const order = await h.queryService.findOrderByIdOrThrow(HARNESS_ORDER_ID);
    expect(order.method).toBe('UNSPECIFIED');
  });
});
