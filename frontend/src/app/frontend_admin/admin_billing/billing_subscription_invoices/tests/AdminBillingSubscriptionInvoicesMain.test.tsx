// RESPONSIBILITY: Integration tests for AdminBillingSubscriptionInvoicesMain covering standalone EN/HI messages, empty state, and visible toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/locales/admin_billing_subscription_invoices_en.json';
import hiMessages from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/locales/admin_billing_subscription_invoices_hi.json';
import AdminBillingSubscriptionInvoicesMain from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/main_view/AdminBillingSubscriptionInvoicesMain';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/components/feedback/AdminBillingSubscriptionInvoicesToastService';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/state/useAdminBillingSubscriptionInvoicesToastStore';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/frontend_admin/admin_billing/billing_subscription_invoices',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_invoices/api/admin_billing_subscription_invoices_api', () => ({
  AdminSubscriptionsApi: {
    fetchInvoices: vi.fn().mockResolvedValue({
      success: true,
      message: 'ok',
      data: [],
      requestId: '11111111-1111-4111-8111-111111111111',
      meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    }),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminBillingSubscriptionInvoicesMain />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingSubscriptionInvoicesMain standalone EN/HI & toast viewport', () => {
  beforeEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('renders empty invoices state in English and shows visible toast viewport', async () => {
    renderMain('en');

    await screen.findByText('No invoices yet');
    expect(screen.getByRole('heading', { name: 'Invoices' })).toBeTruthy();

    act(() => adminToast.success('Invoice ready', 'invoices-test-toast'));
    expect(screen.getByTestId('invoices-toast-viewport')).toBeTruthy();
    expect(screen.getByText('Invoice ready')).toBeTruthy();
    fireEvent.click(screen.getByTestId('invoices-toast-dismiss'));
    expect(screen.queryByTestId('invoices-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone messages without raw translation key leaks', async () => {
    renderMain('hi');

    await screen.findByText('अभी कोई इनवॉइस नहीं है');
    expect(screen.getByRole('heading', { name: 'इनवॉइस' })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/subscriptions\.(shared|admin_|Admin)/);
  });
});
