// RESPONSIBILITY: Regression tests for catalog MSW 201/IDEMPOTENCY_HIT/400/404/409, DTO cleanliness & query-param parity.
import { render, act, renderHook } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'manager-test-1', tenantId: 'tenant-test-1', role: 'MANAGER' },
  }),
}));

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/api/manager_sales_billing_store_products_catalog.api';
import StoreProductsCatalogMain from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogMain';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/config/manager_sales_billing_store_products_catalog.url_config';
import { useManagerStoreProductsProductMutations } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsProductMutations';
import { managerStoreHandlers, resetManagerStoreProductsCatalogMockState } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/mocks/handlers/ManagerStoreProductsCatalogMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerStoreHandlers);
  resetManagerStoreProductsCatalogMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerStoreProductsCatalogMockHandlers & DTO regressions', () => {
  it('returns 201 Created, X-Cache: IDEMPOTENCY_HIT replay, 409 conflict, 400 malformed JSON, and 404 missing', async () => {
    const key = crypto.randomUUID();
    const url = ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE);
    const body = { name: 'Shaker Pro', category: 'Accessories', price: 45000, stock: 10 };

    const created = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) });
    expect(created.status).toBe(201);

    const replay = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(body) });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const conflict = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify({ ...body, stock: 99 }) });
    expect(conflict.status).toBe(409);

    const badJson = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: '{bad' });
    expect(badJson.status).toBe(400);

    const missing = await fetch(`${url}/no-such-id`, { method: 'DELETE', headers: { 'Idempotency-Key': crypto.randomUUID() } });
    expect(missing.status).toBe(404);
  });

  it('omits startDate/endDate/empty search on GET /products and omits idempotencyKey from POST body', async () => {
    const listSpy = vi.spyOn(ManagerStoreProductsApi, 'fetchProducts');
    render(<ManagerMocksTestProviders><StoreProductsCatalogMain /></ManagerMocksTestProviders>);
    const firstParams = listSpy.mock.calls[0]?.[0] ?? {};
    expect('startDate' in firstParams).toBe(false);
    expect('endDate' in firstParams).toBe(false);
    expect('search' in firstParams).toBe(false);
    listSpy.mockRestore();

    const createSpy = vi.spyOn(ManagerStoreProductsApi, 'createProduct');
    const { result } = renderHook(
      () => useManagerStoreProductsProductMutations(vi.fn(), vi.fn(), vi.fn(), null),
      { wrapper: ManagerMocksTestProviders },
    );
    await act(async () => {
      await result.current.saveProduct({ name: 'BCAA', category: 'Supplements', price: 1200, stock: 5 });
    });
    const sentBody = (createSpy.mock.calls[0]?.[0] ?? {}) as Record<string, unknown>;
    expect('idempotencyKey' in sentBody).toBe(false);
    expect(sentBody.price).toBe(120000);
    createSpy.mockRestore();
  });
});
