// RESPONSIBILITY: Integration tests for AdminBillingSubscriptionsOverviewMain covering standalone EN/HI keys, raw error redaction, zero-value KPIs, and visible toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/locales/admin_billing_subscriptions_overview_en.json';
import hiMessages from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/locales/admin_billing_subscriptions_overview_hi.json';
import AdminBillingSubscriptionsOverviewMain from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/main_view/AdminBillingSubscriptionsOverviewMain';
import { AdminSubscriptionsApi } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/components/feedback/AdminBillingSubscriptionsOverviewToastService';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_subscriptions_overview/state/useAdminBillingSubscriptionsOverviewToastStore';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_billing/billing_subscriptions_overview/api/admin_billing_subscriptions_overview_api', () => ({
  AdminSubscriptionsApi: {
    fetchSubscription: vi.fn(),
    fetchKPIs: vi.fn(),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminBillingSubscriptionsOverviewMain />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingSubscriptionsOverviewMain standalone EN/HI, redaction & toast viewport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('redacts raw Error messages on fetch failure and renders toast viewport', async () => {
    vi.mocked(AdminSubscriptionsApi.fetchSubscription).mockRejectedValueOnce(new Error('SQL secret stack leak'));
    vi.mocked(AdminSubscriptionsApi.fetchKPIs).mockRejectedValueOnce(new Error('DB trace leak'));
    renderMain('en');

    await screen.findByText('Subscription details could not be loaded.');
    await screen.findByText('Billing summary could not be loaded.');
    expect(document.body.textContent).not.toContain('SQL secret stack leak');
    expect(document.body.textContent).not.toContain('DB trace leak');

    act(() => adminToast.success('Auto-renew updated', 'overview-test-toast'));
    expect(screen.getByTestId('subscriptions-overview-toast-viewport')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByTestId('subscriptions-overview-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone KPI labels without raw translation key leaks and preserves 0 values', async () => {
    vi.mocked(AdminSubscriptionsApi.fetchSubscription).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: {
        planId: '33333333-3333-4333-8333-333333333301',
        planName: 'Growth',
        tier: 'growth',
        monthlyPrice: 0,
        annualPrice: 0,
        billingCycle: 'monthly',
        status: 'active',
        currentPeriodStart: '2026-01-01T00:00:00Z',
        currentPeriodEnd: '2026-02-01T00:00:00Z',
        nextBillingDate: '2026-02-01T00:00:00Z',
        autoRenew: true,
        gymCount: 1,
        memberLimit: 100,
        staffLimit: 10,
        storageGb: 5,
      },
      requestId: '11111111-1111-4111-8111-111111111111',
    } as never);
    vi.mocked(AdminSubscriptionsApi.fetchKPIs).mockResolvedValueOnce({
      success: true,
      message: 'ok',
      data: {
        currentPlan: 'Growth',
        monthlySpend: 0,
        totalInvoices: 0,
        nextBillingAmount: 0,
        daysUntilRenewal: 0,
        savedWithAnnual: 0,
      },
      requestId: '22222222-2222-4222-8222-222222222222',
    } as never);
    renderMain('hi');

    await screen.findByTestId('admin_subscriptions-adminsubscriptionskpis-summary');
    expect(screen.getByRole('heading', { level: 1, name: 'ओवरव्यू' })).toBeTruthy();
    expect(screen.getByText(/सभी समय/)).toBeTruthy();
    expect(screen.getByText(/शेष दिन/)).toBeTruthy();
    expect(screen.getByText(/मासिक बिलिंग की तुलना में/)).toBeTruthy();
    expect(screen.getByTestId('admin_subscriptions-adminsubscriptionskpis-kpi-3').textContent).toContain('0');
    expect(screen.getByTestId('admin_subscriptions-adminsubscriptionskpis-kpi-5').textContent).toContain('0');
    expect(document.body.textContent).not.toMatch(/subscriptions\.(admin_|Admin)|admin_billing_subscriptions_overview\./);
  });
});
