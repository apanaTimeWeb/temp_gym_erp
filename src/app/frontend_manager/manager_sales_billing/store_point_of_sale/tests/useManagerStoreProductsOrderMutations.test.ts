import { act, renderHook } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerStoreProductsQueryKeys } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.query_keys';
import { useManagerStoreProductsOrderMutations } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsOrderMutations';
import { managerStoreHandlers, resetManagerStorePointOfSaleMockState } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/mocks/handlers/ManagerStorePointOfSaleMockHandlers';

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

  it('scopes POS query keys by tenant and user identity', () => {
    const keyA = ManagerStoreProductsQueryKeys.products({ page: '1' }, { tenantId: 'gym-1', userId: 'mgr-1' });
    const keyB = ManagerStoreProductsQueryKeys.products({ page: '1' }, { tenantId: 'gym-2', userId: 'mgr-1' });
    expect(keyA).not.toEqual(keyB);
    expect(keyA.slice(0, 3)).toEqual(ManagerStoreProductsQueryKeys.scopedAll({ tenantId: 'gym-1', userId: 'mgr-1' }));
  });

  it('throws ManagerInfrastructureDomainError instead of returning fallback data when order creation fails', async () => {
    const onSuccess = vi.fn();
    const { result } = renderHook(
      () => useManagerStoreProductsOrderMutations(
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
      await expect(result.current.placeOrder()).rejects.toBeInstanceOf(ManagerInfrastructureDomainError);
    });
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
