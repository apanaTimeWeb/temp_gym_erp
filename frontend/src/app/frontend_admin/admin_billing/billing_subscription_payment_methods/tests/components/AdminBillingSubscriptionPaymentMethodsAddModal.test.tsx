// RESPONSIBILITY: Regression tests for AdminBillingSubscriptionPaymentMethodsAddModal (retry-safe Idempotency-Key & safe 500 masking).
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import AdminBillingSubscriptionPaymentMethodsAddModal from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/payment_method/AdminBillingSubscriptionPaymentMethodsAddModal';

const addMock = vi.fn();
const toastSuccess = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({ usePermissions: () => ({ user: { id: 'u-1', tenantId: 'gym-1' } }) }));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/feedback/AdminBillingSubscriptionPaymentMethodsToastService', () => ({
  adminToast: { success: (...args: unknown[]) => toastSuccess(...args) },
}));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api', () => ({
  AdminSubscriptionsApi: { addPaymentMethod: (...args: unknown[]) => addMock(...args) },
}));

describe('AdminBillingSubscriptionPaymentMethodsAddModal', () => {
  beforeEach(() => {
    addMock.mockReset();
    toastSuccess.mockReset();
  });

  it('masks raw errors and reuses the same Idempotency-Key across failed retries', async () => {
    addMock.mockRejectedValue(new Error('Postgres ECONNREFUSED stack'));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminBillingSubscriptionPaymentMethodsAddModal isOpen onClose={vi.fn()} />
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByTestId('admin_subscriptions-add-pm-last4'), { target: { value: '4242' } });
    fireEvent.click(screen.getByTestId('admin_subscriptions-add-pm-submit'));
    expect(await screen.findByTestId('admin_subscriptions-add-pm-error')).toHaveTextContent('admin_billing_subscription_payment_methods.requestFailed');
    expect(toastSuccess).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('admin_subscriptions-add-pm-submit'));
    await waitFor(() => expect(addMock).toHaveBeenCalledTimes(2));
    expect(addMock.mock.calls[0]?.[1]).toBeTruthy();
    expect(addMock.mock.calls[0]?.[1]).toBe(addMock.mock.calls[1]?.[1]);
  });
});
