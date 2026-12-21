// RESPONSIBILITY: Integration tests for AdminBillingPlansCatalogMain covering standalone EN/HI messages, filtered empty Clear Filters, and visible toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_plans_catalog/locales/admin_billing_plans_catalog_en.json';
import hiMessages from '@/app/frontend_admin/admin_billing/billing_plans_catalog/locales/admin_billing_plans_catalog_hi.json';
import AdminBillingPlansCatalogMain from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/main_view/AdminBillingPlansCatalogMain';
import { AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/components/feedback/AdminBillingPlansCatalogConfirmProvider';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_plans_catalog/state/useAdminBillingPlansCatalogToastStore';

let mockSearchQuery = '';
const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: mockPush }),
  usePathname: () => '/frontend_admin/admin_billing/billing_plans_catalog',
  useSearchParams: () => new URLSearchParams(mockSearchQuery),
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_billing/billing_plans_catalog/api/admin_billing_plans_catalog_api', () => ({
  AdminPlansApi: {
    fetchAllPlans: vi.fn().mockResolvedValue({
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
        <AdminNavigationLayoutConfirmProvider>
          <AdminBillingPlansCatalogMain />
        </AdminNavigationLayoutConfirmProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingPlansCatalogMain standalone EN/HI & toast viewport', () => {
  beforeEach(() => {
    mockSearchQuery = '';
    mockPush.mockReset();
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('renders filtered empty state in English with Clear Filters CTA and shows visible toast', async () => {
    mockSearchQuery = 'search=MISSING&tier=Gold';
    renderMain('en');

    const clearBtn = await screen.findByTestId('admin_plans-clear-filters');
    expect(screen.getByText('No plans match your search or tier filter.')).toBeTruthy();
    fireEvent.click(clearBtn);
    expect(mockPush).toHaveBeenCalled();

    act(() => useAdminNavigationLayoutToastStore.getState().showToast('Plan saved', 'success', 'plans-test-toast'));
    expect(screen.getByTestId('plans-toast-viewport')).toBeTruthy();
    expect(screen.getByText('Plan saved')).toBeTruthy();
    fireEvent.click(screen.getByTestId('plans-toast-dismiss'));
    expect(screen.queryByTestId('plans-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone messages without raw translation key leaks', async () => {
    mockSearchQuery = 'search=MISSING';
    renderMain('hi');

    await screen.findByText('आपकी खोज या टियर फ़िल्टर से कोई प्लान मेल नहीं खाता।');
    expect(screen.getByText('फ़िल्टर साफ़ करें')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/plans\.(shared|admin_plans_|validation\.)/);
  });
});
