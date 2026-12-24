// RESPONSIBILITY: Integration tests for AdminBillingSubscriptionPlansMain covering standalone EN/HI messages, raw error redaction, and visible toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscription_plans/locales/admin_billing_subscription_plans_en.json';
import hiMessages from '@/app/frontend_admin/admin_billing/billing_subscription_plans/locales/admin_billing_subscription_plans_hi.json';
import AdminBillingSubscriptionPlansMain from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/main_view/AdminBillingSubscriptionPlansMain';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/components/feedback/AdminBillingSubscriptionPlansToastService';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_subscription_plans/state/useAdminBillingSubscriptionPlansToastStore';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_plans/api/admin_billing_subscription_plans_api', () => ({
  AdminSubscriptionsApi: {
    fetchSubscription: vi.fn(),
    fetchPlans: vi.fn(),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminBillingSubscriptionPlansMain />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingSubscriptionPlansMain standalone EN/HI, redaction & toast viewport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('redacts raw Error messages on plans fetch failure and renders toast viewport', async () => {
    vi.mocked(AdminSubscriptionsApi.fetchSubscription).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: { planId: '33333333-3333-4333-8333-333333333301', autoRenew: true },
      requestId: '11111111-1111-4111-8111-111111111111',
    } as never);
    vi.mocked(AdminSubscriptionsApi.fetchPlans).mockRejectedValueOnce(new Error('SQL secret stack leak'));
    renderMain('en');

    await screen.findByText('Plans could not be loaded.');
    expect(document.body.textContent).not.toContain('SQL secret stack leak');

    act(() => adminToast.success('Plan upgraded', 'plans-test-toast'));
    expect(screen.getByTestId('subscription-plans-toast-viewport')).toBeTruthy();
    fireEvent.click(screen.getByTestId('subscription-plans-toast-dismiss'));
    expect(screen.queryByTestId('subscription-plans-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone messages without raw translation key leaks', async () => {
    vi.mocked(AdminSubscriptionsApi.fetchSubscription).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: { planId: '33333333-3333-4333-8333-333333333301', autoRenew: true },
      requestId: '11111111-1111-4111-8111-111111111111',
    } as never);
    vi.mocked(AdminSubscriptionsApi.fetchPlans).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: [],
      requestId: '22222222-2222-4222-8222-222222222222',
    } as never);
    renderMain('hi');

    await screen.findByText('कोई प्लान उपलब्ध नहीं है।');
    expect(screen.getByRole('heading', { level: 1, name: 'प्लान अपग्रेड करें' })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/subscriptions\.(shared|admin_|Admin)/);
  });
});
