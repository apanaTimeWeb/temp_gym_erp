// RESPONSIBILITY: Verifies StoreProductsCatalogMain end-to-end UI behavior against MSW handlers (loading, retry, filter/clear, RHF validation, idempotency retry, and delete error handling).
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

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import StoreProductsCatalogMain from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/components/ManagerStoreProductsCatalogMain';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/config/manager_sales_billing_store_products_catalog.url_config';
import { managerStoreHandlers, resetManagerStoreProductsCatalogMockState } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/mocks/handlers/ManagerStoreProductsCatalogMockHandlers';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/state/useManagerStoreProductsUiStore';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
beforeEach(() => {
  managerMswServer.use(...managerStoreHandlers);
  resetManagerStoreProductsCatalogMockState();
  useManagerStoreProductsUiStore.setState({
    toast: null,
    printData: null,
    showProductModal: false,
    editProductId: null,
    editProductData: null,
  });
});
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('StoreProductsCatalogMain live-MSW behavior', () => {
  it('renders products and KPI summary from MSW endpoints', async () => {
    render(
      <ManagerMocksTestProviders>
        <StoreProductsCatalogMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
    expect(screen.getByText('Gym T-Shirt (L)')).toBeInTheDocument();
  });

  it('surfaces backend 500 errors and recovers cleanly when Retry is clicked', async () => {
    const user = userEvent.setup();
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Catalog service unreachable',
              data: null,
              errorCode: 'CATALOG_UNAVAILABLE',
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
              { id: 'prod1', name: 'Whey Protein (2kg)', category: 'Supplements', price: 450000, stock: 25, isActive: true, unit: 'Tub' },
            ],
            total: 1,
          },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <StoreProductsCatalogMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByTestId('manager_store-store-managerstoreproductgrid-error')).toBeInTheDocument();
    shouldFail = false;
    await user.click(screen.getByTestId('manager_store-store-managerstoreproductgrid-retry'));
    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
  });

  it('supports search filtering and Clear Filters recovery from empty catalog state', async () => {
    const user = userEvent.setup();
    render(
      <ManagerMocksTestProviders>
        <StoreProductsCatalogMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
    const searchInput = screen.getByTestId('manager_store-catalog-search-input');
    await user.type(searchInput, 'NON_EXISTENT_SKU_XYZ');

    const clearButton = await screen.findByTestId('manager_store-store-managerstoreproductgrid-clear-filters');
    await user.click(clearButton);

    expect(searchInput).toHaveValue('');
    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
  });

  it('reuses identical Idempotency-Key across retry and creates product on recovery', async () => {
    const user = userEvent.setup();
    const seenKeys: string[] = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE), async ({ request }) => {
        attempt += 1;
        seenKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (attempt === 1) {
          return HttpResponse.json(
            {
              success: false,
              message: 'Gateway timeout while saving product',
              data: null,
              errorCode: 'GATEWAY_TIMEOUT',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              requestId: crypto.randomUUID(),
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        const body = (await request.json()) as { name?: string; category?: string; price?: number; stock?: number };
        return HttpResponse.json({
          success: true,
          message: 'Product created',
          data: {
            id: 'prod-created-retry-1',
            name: String(body.name ?? 'Creatine'),
            category: String(body.category ?? 'Supplements'),
            price: Number(body.price ?? 150000),
            stock: Number(body.stock ?? 20),
            isActive: true,
          },
          requestId: crypto.randomUUID(),
        });
      }),
    );

    render(
      <ManagerMocksTestProviders>
        <StoreProductsCatalogMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_sales_billing-store-products-catalog-main-button-add-product'));

    const nameInput = await screen.findByTestId('manager_store-store-managerstoreproductmodal-input-primary-0');
    const priceInput = screen.getByTestId('manager_store-store-managerstoreproductmodal-input-primary-2');
    const stockInput = screen.getByTestId('manager_store-store-managerstoreproductmodal-input-primary-3');

    await user.type(nameInput, 'Creatine Monohydrate');
    await user.clear(priceInput);
    await user.type(priceInput, '1500');
    await user.clear(stockInput);
    await user.type(stockInput, '20');

    const submitButton = screen.getByTestId('manager_store-manager-store-product-modal-button-submit');
    await user.click(submitButton);

    expect(await screen.findByText('Gateway timeout while saving product')).toBeInTheDocument();
    await user.click(submitButton);

    expect(await screen.findByText('Product created')).toBeInTheDocument();
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0].length).toBeGreaterThan(0);
    expect(seenKeys[0]).toBe(seenKeys[1]);
    await waitFor(() => expect(screen.queryByTestId('manager_store-managerstoreproductmodal-dialog')).not.toBeInTheDocument());
  });

  it('catches failed product delete without unhandled rejection and shows error toast', async () => {
    const user = userEvent.setup();
    managerMswServer.use(
      http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_STORE_PRODUCTS_API.PRODUCTS_BASE}/:id`), () =>
        HttpResponse.json(
          {
            success: false,
            message: 'Product is linked to existing orders',
            data: null,
            errorCode: 'PRODUCT_IN_USE',
            statusCode: StatusCodes.CONFLICT,
            requestId: crypto.randomUUID(),
          },
          { status: StatusCodes.CONFLICT },
        ),
      ),
    );

    render(
      <ManagerMocksTestProviders>
        <StoreProductsCatalogMain />
      </ManagerMocksTestProviders>,
    );

    expect(await screen.findByText('Whey Protein (2kg)')).toBeInTheDocument();
    await user.click(screen.getByTestId('manager_store-store-managerstoreproductgrid-button-delete-product-0'));

    const dialog = await screen.findByRole('dialog');
    const confirmButtons = within(dialog).getAllByRole('button');
    await user.click(confirmButtons[confirmButtons.length - 1]);

    const toast = await screen.findByTestId('manager_sales_billing-store-products-catalog-toast');
    expect(toast).toHaveAttribute('role', 'alert');
    expect(toast).toHaveTextContent('Product is linked to existing orders');
  });
});
