// RESPONSIBILITY: Regression tests for ManagerStoreOrderManagementLifecycleModal (500 masking, retry-safe Idempotency-Key, dot-segment URL guard).
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ManagerStoreOrderManagementLifecycleModal from '@/app/frontend_manager/manager_sales_billing/store_order_management/components/ManagerStoreOrderManagementLifecycleModal';
import { MANAGER_STORE_PRODUCTS_API } from '@/app/frontend_manager/manager_sales_billing/store_order_management/config/manager_sales_billing_store_order_management.url_config';

const cancelMock = vi.fn();
const returnMock = vi.fn();
const toastSuccess = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/toast', () => ({ toast: { success: (...args: unknown[]) => toastSuccess(...args) } }));
vi.mock('@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.api', () => ({
  cancelStoreOrder: (...args: unknown[]) => cancelMock(...args),
  returnStoreOrder: (...args: unknown[]) => returnMock(...args),
}));

describe('ManagerStoreOrderManagementLifecycleModal', () => {
  beforeEach(() => {
    cancelMock.mockReset();
    returnMock.mockReset();
    toastSuccess.mockReset();
  });

  it('masks 500 error details and reuses Idempotency-Key across retries', async () => {
    cancelMock.mockRejectedValue(new Error('Postgres ECONNREFUSED stack'));
    render(
      <ManagerStoreOrderManagementLifecycleModal
        target={{ id: 'ord-1', orderNumber: 'ORD-001', mode: 'CANCEL' }}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByTestId('manager_store-order-lifecycle-reason'), { target: { value: 'Customer requested' } });
    fireEvent.click(screen.getByTestId('manager_store-order-lifecycle-confirm'));
    expect(await screen.findByTestId('manager_store-order-lifecycle-error')).toHaveTextContent('LIFECYCLE_ERROR_FALLBACK');
    expect(toastSuccess).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('manager_store-order-lifecycle-confirm'));
    await waitFor(() => expect(cancelMock).toHaveBeenCalledTimes(2));
    expect(cancelMock.mock.calls[0]?.[2]).toBeTruthy();
    expect(cancelMock.mock.calls[0]?.[2]).toBe(cancelMock.mock.calls[1]?.[2]);
  });

  it('fails closed on empty or dot-segment identifiers in ORDER_CANCEL and ORDER_RETURN', () => {
    expect(() => MANAGER_STORE_PRODUCTS_API.ORDER_CANCEL('')).toThrow(TypeError);
    expect(() => MANAGER_STORE_PRODUCTS_API.ORDER_CANCEL('..')).toThrow(TypeError);
    expect(() => MANAGER_STORE_PRODUCTS_API.ORDER_RETURN('.')).toThrow(TypeError);
    expect(() => MANAGER_STORE_PRODUCTS_API.ORDER_RETURN('   ')).toThrow(TypeError);
  });
});
