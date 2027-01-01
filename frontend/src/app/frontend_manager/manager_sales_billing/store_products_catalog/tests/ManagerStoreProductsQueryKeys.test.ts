import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'mgr-1', tenantId: 'gym-1', role: 'MANAGER' },
  }),
}));

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/config/manager_sales_billing_store_products_catalog.url_config';
import {
  isSameStoreCatalogScope,
  ManagerStoreProductsQueryKeys,
} from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/api/manager_sales_billing_store_products_catalog.query_keys';
import { ManagerEnvConfig } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/constants/ManagerStoreProductsCatalogLocalEnvConfig';
import { useManagerStoreProductsProductMutations } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsProductMutations';
import { managerStoreHandlers, resetManagerStoreProductsCatalogMockState } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/mocks/handlers/ManagerStoreProductsCatalogMockHandlers';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalDomainError';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerStoreHandlers);
  resetManagerStoreProductsCatalogMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('manager_store_products_catalog query-key & live-API contracts', () => {
  it('uses a stable, feature-specific root and isolates cache entries by tenant/branch/user scope', () => {
    expect(ManagerStoreProductsQueryKeys.all).toEqual(['manager_store_products_catalog']);
    const scopeA = { tenantId: 'gym-1', userId: 'mgr-1' };
    const scopeB = { tenantId: 'gym-2', userId: 'mgr-1' };
    const scopeC = { tenantId: 'gym-1', branchId: 'branch-b', userId: 'mgr-1' };
    const keyA = ManagerStoreProductsQueryKeys.products({ page: '1' }, scopeA);
    expect(ManagerStoreProductsQueryKeys.scopedAll(scopeA)).toEqual(['manager_store_products_catalog', 'gym-1', 'all', 'mgr-1']);
    expect(keyA).not.toEqual(ManagerStoreProductsQueryKeys.products({ page: '1' }, scopeB));
    expect(keyA).not.toEqual(ManagerStoreProductsQueryKeys.products({ page: '1' }, scopeC));
    expect(isSameStoreCatalogScope(keyA, scopeA)).toBe(true);
    expect(isSameStoreCatalogScope(keyA, scopeC)).toBe(false);
    expect(ManagerStoreProductsQueryKeys.summary(scopeA)).not.toEqual(
      ManagerStoreProductsQueryKeys.summary(scopeB),
    );
  });

  it('defaults demoMode to false for live production safety', () => {
    expect(ManagerEnvConfig.demoMode).toBe(false);
  });

  it('throws ManagerInfrastructureDomainError when product deletion fails', async () => {
    managerMswServer.use(
      http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE}/:id`), () =>
        HttpResponse.json(
          { success: false, message: 'Product deletion blocked by open order', data: null, errorCode: 'PRODUCT_IN_USE', statusCode: StatusCodes.CONFLICT, requestId: crypto.randomUUID() },
          { status: StatusCodes.CONFLICT },
        ),
      ),
    );
    const setProducts = vi.fn();
    const setSummary = vi.fn();
    const showToast = vi.fn();

    const { result } = renderHook(
      () => useManagerStoreProductsProductMutations(setProducts, setSummary, showToast, null),
      { wrapper: ManagerMocksTestProviders },
    );

    let caughtError: unknown;
    await act(async () => {
      try {
        await result.current.deleteProduct('prod-1');
      } catch (err) {
        caughtError = err;
      }
    });
    expect(caughtError).toBeInstanceOf(ManagerInfrastructureDomainError);
    expect((caughtError as Error).message).toBe('Product deletion blocked by open order');
    expect(setProducts).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
  });
});
