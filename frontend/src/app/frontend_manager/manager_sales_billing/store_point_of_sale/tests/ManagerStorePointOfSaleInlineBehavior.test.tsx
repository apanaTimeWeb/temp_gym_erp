// RESPONSIBILITY: Verifies the inline Store Point of Sale workspace renders real MSW products and updates the cart.
import { StatusCodes } from 'http-status-codes';
import { HttpResponse, http } from 'msw';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'manager-test-1', tenantId: 'tenant-test-1', role: 'MANAGER' },
  }),
}));

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/config/manager_sales_billing_store_point_of_sale.url_config';
import StorePointOfSaleMain from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSaleMain';
import { managerStoreHandlers, resetManagerStorePointOfSaleMockState } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/mocks/handlers/ManagerStorePointOfSaleMockHandlers';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/state/useManagerStoreProductsUiStore';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  // Catalog and POS declare the same product URL; select the owning fixture for this test.
  managerMswServer.use(...managerStoreHandlers);
  resetManagerStorePointOfSaleMockState();
  useManagerStoreProductsUiStore.getState().resetOrder();
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('StorePointOfSaleMain inline POS workspace', () => {
  it('renders products from MSW and lets the manager add items to the inline cart', async () => {
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <StorePointOfSaleMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
    const submitButton = screen.getByTestId('manager_store-pos-inline-submit');
    expect(submitButton).toBeDisabled();

    await user.click(screen.getByTestId('manager_store-pos-inline-add-prod1'));
    expect(submitButton).toBeEnabled();
    expect(screen.getByTestId('manager_store-pos-inline-inc-0')).toBeInTheDocument();
  });

  it('surfaces backend catalog error and recovers cleanly on retry', async () => {
    const user = userEvent.setup();
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Catalog temporarily unavailable',
              data: null,
              errorCode: 'SERVICE_UNAVAILABLE',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              requestId: crypto.randomUUID(),
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return HttpResponse.json({
          success: true,
          message: 'Products fetched',
          data: {
            products: [
              { id: 'prod1', name: 'Whey Protein (2kg)', category: 'Supplements', price: 4500, stock: 12, unit: 'tub', isActive: true },
            ],
            total: 1,
          },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <StorePointOfSaleMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByTestId('manager_store-pos-error')).toBeInTheDocument();
    shouldFail = false;
    await user.click(screen.getByTestId('manager_store-pos-retry'));
    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
  });

  it('allows clearing active search filters from the empty catalog state', async () => {
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <StorePointOfSaleMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
    const searchInput = screen.getByTestId('manager_store-pos-inline-search');
    await user.type(searchInput, 'NON_EXISTENT_ITEM_XYZ');

    const clearButton = await screen.findByTestId('manager_store-pos-empty-clear-filters');
    await user.click(clearButton);

    expect(searchInput).toHaveValue('');
    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
  });

  it('reuses the exact same Idempotency-Key when retrying an order after a transient 500 failure', async () => {
    const user = userEvent.setup();
    const capturedKeys: string[] = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.ORDERS_BASE), async ({ request }) => {
        attempt += 1;
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Temporary checkout gateway timeout',
              data: null,
              errorCode: 'GATEWAY_TIMEOUT',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              requestId: crypto.randomUUID(),
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = (await request.json()) as { items?: Array<{ productId: string; qty: number }> };
        return HttpResponse.json({
          success: true,
          message: 'Order recorded',
          data: {
            id: 'ord-pos-retry-1',
            items: (body.items ?? []).map((item, idx) => ({
              id: `ord-item-${idx}`,
              qty: item.qty,
              price: 4500,
              product: { name: 'Whey Protein (2kg)', unit: 'tub' },
            })),
            total: 4500,
            method: 'Cash',
            status: 'COMPLETED',
            returnStatus: 'NONE',
            createdAt: '2026-06-15T10:00:00.000Z',
          },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <StorePointOfSaleMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_store-pos-inline-add-prod1'));

    const submitButton = screen.getByTestId('manager_store-pos-inline-submit');
    await user.click(submitButton);
    const firstDialog = await screen.findByRole('dialog');
    const firstConfirmButtons = within(firstDialog).getAllByRole('button');
    await user.click(firstConfirmButtons[firstConfirmButtons.length - 1]);

    // First attempt fails -> cart stays intact so manager can retry safely
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(submitButton).toBeEnabled();

    await user.click(submitButton);
    const secondDialog = await screen.findByRole('dialog');
    const secondConfirmButtons = within(secondDialog).getAllByRole('button');
    await user.click(secondConfirmButtons[secondConfirmButtons.length - 1]);

    expect(await screen.findByText('Order recorded')).toBeInTheDocument();
    expect(capturedKeys).toHaveLength(2);
    expect(capturedKeys[0].length).toBeGreaterThan(0);
    expect(capturedKeys[0]).toBe(capturedKeys[1]);
    await waitFor(() => expect(submitButton).toBeDisabled());
  });
});
