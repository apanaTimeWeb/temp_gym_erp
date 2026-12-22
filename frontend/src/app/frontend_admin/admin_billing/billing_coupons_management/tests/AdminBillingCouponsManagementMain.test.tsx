// RESPONSIBILITY: Integration tests for AdminBillingCouponsManagementMain covering standalone EN/HI messages, filtered empty Clear Filters, and visible toast viewport.
// DATA FLOW: Real EN/HI locale JSON + QueryClient + ToastStore -> Main UI assertions.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import enMessages from '@/app/frontend_admin/admin_billing/billing_coupons_management/locales/admin_billing_coupons_management_en.json';
import hiMessages from '@/app/frontend_admin/admin_billing/billing_coupons_management/locales/admin_billing_coupons_management_hi.json';
import AdminBillingCouponsManagementMain from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/main_view/AdminBillingCouponsManagementMain';
import { AdminNavigationLayoutConfirmProvider } from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/feedback/AdminBillingCouponsManagementConfirmProvider';
import { adminToast } from '@/app/frontend_admin/admin_billing/billing_coupons_management/components/feedback/AdminBillingCouponsManagementToastService';
import { useAdminCouponsStore } from '@/app/frontend_admin/admin_billing/billing_coupons_management/state/useAdminBillingCouponsManagementStore';
import { useAdminNavigationLayoutToastStore } from '@/app/frontend_admin/admin_billing/billing_coupons_management/state/useAdminBillingCouponsManagementToastStore';

let mockSearchQuery = '';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => '/frontend_admin/admin_billing/billing_coupons_management',
  useSearchParams: () => new URLSearchParams(mockSearchQuery),
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

vi.mock('@/app/frontend_admin/admin_billing/billing_coupons_management/api/admin_billing_coupons_management_api', () => ({
  AdminCouponsApi: {
    fetchCoupons: vi.fn().mockResolvedValue({ success: true, message: 'ok', data: [], requestId: '11111111-1111-4111-8111-111111111111', meta: { total: 0, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false } }),
    fetchKPIs: vi.fn().mockResolvedValue({ success: true, message: 'ok', data: { totalCoupons: 0, activeCoupons: 0, totalRedeemed: 0, revenueLost: 0 }, requestId: '22222222-2222-4222-8222-222222222222' }),
    fetchBranchReferences: vi.fn().mockResolvedValue({ success: true, message: 'ok', data: [], requestId: '33333333-3333-4333-8333-333333333333' }),
  },
}));

function renderMain(locale: 'en' | 'hi') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const messages = locale === 'hi' ? hiMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <QueryClientProvider client={client}>
        <AdminNavigationLayoutConfirmProvider>
          <AdminBillingCouponsManagementMain />
        </AdminNavigationLayoutConfirmProvider>
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminBillingCouponsManagementMain standalone EN/HI & toast viewport', () => {
  beforeEach(() => {
    mockSearchQuery = '';
    useAdminCouponsStore.setState({ search: '', statusFilter: 'all', dateRange: 'all_time', currentPage: 1, showModal: false, editId: null });
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });
  afterEach(() => {
    useAdminNavigationLayoutToastStore.setState({ toast: null });
  });

  it('renders filtered empty state in English with Clear Filters CTA and shows visible toast', async () => {
    mockSearchQuery = 'search=NONEXISTENT&status=active';
    renderMain('en');

    const clearBtn = await screen.findByTestId('admin_coupons-clear-filters');
    expect(screen.getByText('No matching coupons found')).toBeTruthy();
    fireEvent.click(clearBtn);
    expect(useAdminCouponsStore.getState().search).toBe('');
    expect(useAdminCouponsStore.getState().statusFilter).toBe('all');

    act(() => adminToast.success('Coupon saved', 'test-toast-1'));
    expect(screen.getByTestId('coupons-toast-viewport')).toBeTruthy();
    expect(screen.getByText('Coupon saved')).toBeTruthy();
    fireEvent.click(screen.getByTestId('coupons-toast-dismiss'));
    expect(screen.queryByTestId('coupons-toast-viewport')).toBeNull();
  });

  it('renders Hindi standalone messages without raw translation key leaks', async () => {
    mockSearchQuery = 'search=MISSING';
    renderMain('hi');

    await screen.findByText('कोई मिलता-जुलता कूपन नहीं मिला');
    expect(screen.getByText('कुल कूपन')).toBeTruthy();
    expect(screen.getByText('फ़िल्टर साफ़ करें')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/coupons\.(shared|admin_coupons_|validation\.)/);
  });
});
