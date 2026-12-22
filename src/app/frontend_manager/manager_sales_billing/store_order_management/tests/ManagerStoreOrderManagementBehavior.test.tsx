// RESPONSIBILITY: Exercises store order management workflows through real UI components and MSW handlers.
import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'manager-test-1', tenantId: 'tenant-test-1', role: 'MANAGER' },
  }),
}));

import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import ManagerStoreOrderManagementMain from '@/app/frontend_manager/manager_sales_billing/store_order_management/components/ManagerStoreOrderManagementMain';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_order_management/config/manager_sales_billing_store_order_management.url_config';
import { resetManagerStoreOrderManagementMockState } from '@/app/frontend_manager/manager_sales_billing/store_order_management/mocks/handlers/ManagerStoreOrderManagementMockHandlers';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => resetManagerStoreOrderManagementMockState());
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('Manager Store Order Management behavior', () => {
  it('renders API-backed orders from MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerStoreOrderManagementMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Store Order Management')).toBeInTheDocument();
    expect(await screen.findByText('ORD-ord1')).toBeInTheDocument();
  });

  it('recovers from a 500 error when the Retry button is clicked', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let calls = 0;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.ORDERS_BASE), () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json({
            success: false,
            requestId: crypto.randomUUID(),
            statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            errorCode: 'INTERNAL_ERROR',
            message: 'Orders service unavailable',
            data: null,
          }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
        }
        return undefined;
      }),
    );

    render(<ManagerMocksTestProviders><ManagerStoreOrderManagementMain /></ManagerMocksTestProviders>);
    expect(await screen.findByTestId('manager_store-orders-error')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_store-orders-retry'));
    expect(await screen.findByText('ORD-ord1')).toBeInTheDocument();
  });

  it('filters orders by search and clears active filters from empty state', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerStoreOrderManagementMain /></ManagerMocksTestProviders>);

    expect(await screen.findByText('ORD-ord1')).toBeInTheDocument();
    const search = screen.getByPlaceholderText('Search...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Order');

    expect(await screen.findByTestId('manager_store-empty-clear-filters')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_store-empty-clear-filters'));
    expect(await screen.findByText('ORD-ord1')).toBeInTheDocument();
  });
});
