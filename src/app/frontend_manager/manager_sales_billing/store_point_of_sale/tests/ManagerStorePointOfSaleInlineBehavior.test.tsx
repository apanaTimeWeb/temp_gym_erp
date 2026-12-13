// RESPONSIBILITY: Verifies the inline Store Point of Sale workspace renders real MSW products and updates the cart.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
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
});
