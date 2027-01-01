// RESPONSIBILITY: Integration tests for AdminBillingSubscriptionPaymentMethodsMain covering standalone EN/HI messages, raw error redaction, UPI aria-label, and toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/locales/admin_billing_subscription_payment_methods_en.json';
import hiMessages from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/locales/admin_billing_subscription_payment_methods_hi.json';
import AdminBillingSubscriptionPaymentMethodsMain from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/main_view/AdminBillingSubscriptionPaymentMethodsMain';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/components/feedback/AdminBillingSubscriptionPaymentMethodsToastService';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/state/useAdminBillingSubscriptionPaymentMethodsToastStore';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_payment_methods/api/admin_billing_subscription_payment_methods_api', () => ({
  AdminSubscriptionsApi: {
    fetchPaymentMethods: vi.fn(),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminBillingSubscriptionPaymentMethodsMain />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingSubscriptionPaymentMethodsMain standalone EN/HI, redaction & toast viewport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('redacts raw Error messages on fetch failure and renders toast viewport', async () => {
    vi.mocked(AdminSubscriptionsApi.fetchPaymentMethods).mockRejectedValueOnce(new Error('SQL secret stack leak'));
    renderMain('en');

    await screen.findByText('Payment methods could not be loaded.');
    expect(document.body.textContent).not.toContain('SQL secret stack leak');

    act(() => adminToast.success('Default updated', 'pm-test-toast'));
    expect(screen.getByTestId('payment-methods-toast-viewport')).toBeTruthy();
    fireEvent.click(screen.getByTestId('payment-methods-toast-dismiss'));
    expect(screen.queryByTestId('payment-methods-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone messages and proper UPI aria-label without raw key leaks', async () => {
    vi.mocked(AdminSubscriptionsApi.fetchPaymentMethods).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: [{ id: 'pm-1', type: 'upi', upiId: 'owner@okaxis', isDefault: true }],
      requestId: '11111111-1111-4111-8111-111111111111',
    } as never);
    renderMain('hi');

    await screen.findByLabelText('UPI भुगतान विधि');
    expect(screen.getByRole('heading', { level: 1, name: 'भुगतान विधियाँ' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'भुगतान विधियाँ' })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/subscriptions\.(shared|admin_|Admin)/);
  });
});
