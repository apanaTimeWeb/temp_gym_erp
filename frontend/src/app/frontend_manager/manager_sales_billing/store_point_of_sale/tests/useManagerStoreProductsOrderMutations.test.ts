import { act, renderHook } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-1', role: 'MANAGER' },
  }),
}));

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import {
  isSameStorePosScope,
  ManagerStoreProductsQueryKeys,
} from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.query_keys';
import { useManagerStoreProductsOrderMutations } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsOrderMutations';
import {
  managerStoreHandlers,
  resetManagerStorePointOfSaleMockState,
} from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/mocks/handlers/ManagerStorePointOfSaleMockHandlers';
import { ManagerStorePointOfSaleDomainError } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStorePointOfSaleDomainError';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerStoreHandlers);
  resetManagerStorePointOfSaleMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('useManagerStoreProductsOrderMutations', () => {
  it('exports the dedicated order mutation hook', () => {
    expect(typeof useManagerStoreProductsOrderMutations).toBe('function');
  });

  it('scopes POS query keys by tenant, branch (all fallback), and user identity', () => {
    const scopeA = { tenantId: 'gym-1', userId: 'mgr-1' };
    const keyA = ManagerStoreProductsQueryKeys.products({ page: '1' }, scopeA);
    const keyB = ManagerStoreProductsQueryKeys.products({ page: '1' }, { tenantId: 'gym-2', userId: 'mgr-1' });
    const keyC = ManagerStoreProductsQueryKeys.products({ page: '1' }, { tenantId: 'gym-1', branchId: 'branch-b', userId: 'mgr-1' });
    expect(keyA).not.toEqual(keyB);
    expect(keyA).not.toEqual(keyC);
    expect(keyA.slice(0, 4)).toEqual(ManagerStoreProductsQueryKeys.scopedAll(scopeA));
    expect(keyA.slice(0, 4)).toEqual(['manager_store', 'gym-1', 'all', 'mgr-1']);
    expect(isSameStorePosScope(keyA, scopeA)).toBe(true);
    expect(isSameStorePosScope(keyA, { tenantId: 'gym-1', branchId: 'branch-b', userId: 'mgr-1' })).toBe(false);
  });

  it('throws ManagerStorePointOfSaleDomainError instead of returning fallback data when order creation fails', async () => {
    const onSuccess = vi.fn();
    const { result } = renderHook(
      () =>
        useManagerStoreProductsOrderMutations(
          [{ productId: 'missing-product', qty: 1, name: 'Ghost Product', price: 1000 }],
          'Cash',
          '',
          false,
          1000,
          onSuccess,
        ),
      { wrapper: ManagerMocksTestProviders },
    );

    await act(async () => {
      await expect(result.current.placeOrder()).rejects.toBeInstanceOf(ManagerStorePointOfSaleDomainError);
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
