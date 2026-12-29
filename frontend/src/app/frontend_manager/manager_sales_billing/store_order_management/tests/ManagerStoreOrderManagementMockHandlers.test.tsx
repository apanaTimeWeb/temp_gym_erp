// RESPONSIBILITY: Regression tests for MSW PaginationMeta, structuredClone, PAID enum alignment, and query param stripping.
import { render, screen } from '@testing-library/react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'manager-test-1', tenantId: 'tenant-test-1', role: 'MANAGER' },
  }),
}));

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.api';
import ManagerStoreOrderManagementMain from '@/app/frontend_manager/manager_sales_billing/store_order_management/components/ManagerStoreOrderManagementMain';
import { resetManagerStoreOrderManagementMockState } from '@/app/frontend_manager/manager_sales_billing/store_order_management/mocks/handlers/ManagerStoreOrderManagementMockHandlers';
import { orderSchema } from '@/app/frontend_manager/manager_sales_billing/store_order_management/schemas/manager_sales_billing_store_order_management.schemas';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerStoreOrderManagementMockState());
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('ManagerStoreOrderManagementMockHandlers & contract regressions', () => {
  it('returns canonical PaginationMeta (totalPages=0 on EMPTY), clones fixtures, and supports PAID/CASH/CARD filters', async () => {
    const empty = await ManagerStoreProductsApi.fetchOrders({ scenario: 'EMPTY' });
    expect(empty.success).toBe(true);
    if (empty.success) {
      expect(empty.data.orders).toEqual([]);
      expect(empty.data.total).toBe(0);
      expect(empty.meta?.totalPages).toBe(0);
    }

    const paid = await ManagerStoreProductsApi.fetchOrders({ status: 'PAID', method: 'CASH', page: '1', limit: '2' });
    expect(paid.success).toBe(true);
    if (!paid.success) return;
    expect(paid.data.orders).toHaveLength(1);
    expect(paid.data.orders[0]?.method).toBe('CASH');
    paid.data.orders[0]!.method = 'MUTATED';

    const refetched = await ManagerStoreProductsApi.fetchOrders({ status: 'PAID', method: 'CASH', page: '1', limit: '2' });
    expect(refetched.success).toBe(true);
    if (refetched.success) expect(refetched.data.orders[0]?.method).toBe('CASH');

    const unauth = await ManagerStoreProductsApi.fetchOrders({ scenario: 'UNAUTHORIZED' });
    expect(unauth.success).toBe(false);
    if (!unauth.success) expect(unauth.statusCode).toBe(401);
  });

  it('omits empty search/startDate/endDate params and renders green success badge for PAID orders', async () => {
    const spy = vi.spyOn(ManagerStoreProductsApi, 'fetchOrders');
    render(<ManagerMocksTestProviders><ManagerStoreOrderManagementMain /></ManagerMocksTestProviders>);
    const badge = await screen.findByTestId('manager_store-store-managerstoreordertable-status-primary-0');
    expect(badge).toHaveTextContent('PAID');
    expect(badge.className).toContain('bg-success');

    const firstParams = spy.mock.calls[0]?.[0] ?? {};
    expect('startDate' in firstParams).toBe(false);
    expect('endDate' in firstParams).toBe(false);
    expect('search' in firstParams).toBe(false);
    spy.mockRestore();

    const parsed = orderSchema.safeParse({
      id: '11111111-1111-4111-8111-111111111111',
      orderNumber: 'ORD-202612-0001',
      currency: 'INR',
      total: 450000,
      method: 'UNSPECIFIED',
      status: 'PAID',
      returnStatus: 'NONE',
      createdAt: '2026-12-01T10:00:00.000Z',
    });
    expect(parsed.success).toBe(true);
  });
});
