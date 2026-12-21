// RESPONSIBILITY: Integration tests for AdminBillingUsageAnalyticsMain covering standalone EN/HI keys, h1 hierarchy, raw error redaction, and visible toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_usage_analytics/locales/admin_billing_usage_analytics_en.json';
import hiMessages from '@/app/frontend_admin/admin_billing/billing_usage_analytics/locales/admin_billing_usage_analytics_hi.json';
import AdminBillingUsageAnalyticsMain from '@/app/frontend_admin/admin_billing/billing_usage_analytics/components/main_view/AdminBillingUsageAnalyticsMain';
import { AdminUsageApi } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/api/admin_billing_usage_analytics_api';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_usage_analytics/state/useAdminBillingUsageAnalyticsToastStore';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_billing/billing_usage_analytics/api/admin_billing_usage_analytics_api', () => ({
  AdminUsageApi: {
    fetchMyUsage: vi.fn(),
    requestUpgrade: vi.fn(),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminBillingUsageAnalyticsMain />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingUsageAnalyticsMain standalone EN/HI, redaction & toast viewport', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('redacts raw Error messages on load failure and renders dismissible toast viewport', async () => {
    vi.mocked(AdminUsageApi.fetchMyUsage).mockRejectedValue(new Error('SQL secret stack leak'));
    renderMain('en');

    await screen.findByText('Unable to load usage data.');
    expect(document.body.textContent).not.toContain('SQL secret stack leak');

    act(() => useAdminNavigationLayoutToastStore.getState().showToast('Upgrade sent', 'success', 'usage-test-toast'));
    expect(screen.getByTestId('usage-analytics-toast-viewport')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByTestId('usage-analytics-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone view with semantic h1 and zero raw translation keys', async () => {
    vi.mocked(AdminUsageApi.fetchMyUsage).mockResolvedValue({
      success: true,
      message: 'ok',
      data: {
        tenantId: 'tenant-1',
        planName: 'Growth',
        planTier: 'Growth',
        billingCycleEnd: '2026-12-01T00:00:00Z',
        monthlyPrice: 4999,
        smsSent: 0,
        smsLimit: 10000,
        databaseGb: 0,
        mediaGb: 0,
        storageLimitGb: 25,
        activeMembers: 0,
        memberLimit: 2000,
        staffCount: 0,
        staffLimit: 15,
        branchCount: 0,
        branchLimit: 5,
        apiCallsToday: 0,
        apiCallsLimit: 100000,
        usageHistory: [],
      },
      requestId: '11111111-1111-4111-8111-111111111111',
    } as never);
    renderMain('hi');

    await screen.findByText('संसाधन उपयोग');
    expect(screen.getByRole('heading', { level: 1, name: 'उपयोग और सदस्यता' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'संसाधन उपयोग' })).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/usage\.(admin_|Admin)|admin_billing_usage_analytics\./);
  });
});
