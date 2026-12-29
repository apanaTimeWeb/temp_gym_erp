// RESPONSIBILITY: Regression tests for POS MSW 201/PAID/IDEMPOTENCY_HIT/409/400 contracts, structuredClone & PaginationMeta.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.api';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/config/manager_sales_billing_store_point_of_sale.url_config';
import { managerStoreHandlers, resetManagerStorePointOfSaleMockState } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/mocks/handlers/ManagerStorePointOfSaleMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerStoreHandlers);
  resetManagerStorePointOfSaleMockState();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerStorePointOfSaleMockHandlers regressions', () => {
  it('returns 201 Created, PAID status, authoritative server price, and X-Cache: IDEMPOTENCY_HIT replay', async () => {
    const key = crypto.randomUUID();
    const url = ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.ORDERS_BASE);
    const payload = { items: [{ productId: 'prod1', qty: 2, price: 1 }], method: 'Cash', total: 2, status: 'PAID' };

    const first = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(first.status).toBe(201);
    const firstBody = (await first.json()) as { data: { total: number; status: string; method: string; currency: string; orderNumber: string } };
    expect(firstBody.data.total).toBe(900000);
    expect(firstBody.data.status).toBe('PAID');
    expect(firstBody.data.method).toBe('CASH');
    expect(firstBody.data.currency).toBe('INR');
    expect(firstBody.data.orderNumber).toContain('POS-');

    const replay = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify(payload) });
    expect(replay.status).toBe(201);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const mismatch = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key }, body: JSON.stringify({ ...payload, method: 'UPI' }) });
    expect(mismatch.status).toBe(409);
  });

  it('rejects malformed JSON (400), insufficient stock (409), and returns totalPages=0 on EMPTY products', async () => {
    const url = ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.ORDERS_BASE);
    const badJson = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': crypto.randomUUID() }, body: '{not-json' });
    expect(badJson.status).toBe(400);

    const overStock = await ManagerStoreProductsApi.createOrder({ items: [{ productId: 'prod3', qty: 999 }], method: 'UPI' }, crypto.randomUUID());
    expect(overStock.success).toBe(false);
    if (!overStock.success) expect(overStock.statusCode).toBe(409);

    const emptyRes = await fetch(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE), { headers: { 'x-manager-mock-scenario': 'EMPTY' } });
    const emptyBody = (await emptyRes.json()) as { meta: { totalPages: number } };
    expect(emptyBody.meta.totalPages).toBe(0);
  });
});
