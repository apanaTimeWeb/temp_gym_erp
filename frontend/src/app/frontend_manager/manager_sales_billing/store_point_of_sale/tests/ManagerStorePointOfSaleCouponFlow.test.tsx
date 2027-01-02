// RESPONSIBILITY: Regression tests for PosModal coupon validation error masking and dot-segment URL guard.
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ManagerStorePointOfSalePosModal from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/components/ManagerStorePointOfSalePosModal';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/config/manager_sales_billing_store_point_of_sale.url_config';

const validateMock = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap', () => ({
  useManagerInfrastructureDialogFocusTrap: () => undefined,
}));
vi.mock('@/components/ui/manager_searchable_dropdown/ManagerSearchableDropdown', () => ({
  default: () => <div data-testid="mock-dropdown" />,
}));
vi.mock('@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.api', () => ({
  validateStoreCoupon: (...args: unknown[]) => validateMock(...args),
}));
vi.mock('@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsLogic', () => ({
  useManagerStoreProductsLogic: () => ({
    showOrderModal: true,
    closeOrderModal: vi.fn(),
    products: [{ id: 'p-1', name: 'Whey', price: 100000, stock: 5 }],
    orderItems: [{ productId: 'p-1', name: 'Whey', price: 100000, qty: 1 }],
    addToOrder: vi.fn(),
    removeFromOrder: vi.fn(),
    updateOrderQty: vi.fn(),
    orderTotal: 100000,
    orderMethod: 'CASH',
    setOrderMethod: vi.fn(),
    customerPhone: '',
    setCustomerPhone: vi.fn(),
    sendViaWhatsapp: false,
    setSendViaWhatsapp: vi.fn(),
    saving: false,
    placeOrder: vi.fn(),
  }),
}));

describe('ManagerStorePointOfSalePosModal coupon & URL safety', () => {
  beforeEach(() => {
    validateMock.mockReset();
  });

  it('masks raw 500/SQL errors from validateStoreCoupon and shows localized fallback', async () => {
    validateMock.mockRejectedValue(new Error('Postgres ECONNREFUSED stack'));
    render(<ManagerStorePointOfSalePosModal />);

    fireEvent.change(screen.getByPlaceholderText('TEXT_COUPON_PLACEHOLDER'), { target: { value: 'SAVE10' } });
    fireEvent.click(screen.getByTestId('manager_store-pos-apply-coupon'));

    await waitFor(() => {
      expect(screen.getByTestId('manager_store-pos-coupon-error')).toHaveTextContent('TEXT_COUPON_INVALID');
    });
  });

  it('fails closed on empty or dot-segment identifiers in url_config', () => {
    for (const bad of ['', '   ', '.', '..']) {
      expect(() => MANAGER_STORE_PRODUCTS_API.PRODUCT_UPDATE(bad)).toThrow(TypeError);
      expect(() => MANAGER_STORE_PRODUCTS_API.PRODUCT_DELETE(bad)).toThrow(TypeError);
    }
  });
});
