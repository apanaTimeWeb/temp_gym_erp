// RESPONSIBILITY: Strict 1:1 logic hook tests for billing_subscription_invoices (FCR-100 — URL page state & clamping).
// DATA FLOW: mocked router/searchParams + queries -> useAdminSubscriptionsLogic -> pagination assertions.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAdminSubscriptionsLogic } from '@/app/frontend_admin/admin_billing/billing_subscription_invoices/hooks/useAdminBillingSubscriptionInvoicesLogic';

const routerReplace = vi.fn();
let currentSearch = 'page=2';
let mockedQueryState = {
  invoices: [{ id: 'inv-1' }],
  invoiceTotal: 25,
  invoiceTotalPages: 3,
  invoicesStatus: 'success',
  invoicesError: null,
  retryInvoices: vi.fn(),
  status: 'success',
  isPending: false,
};

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(currentSearch),
  usePathname: () => '/frontend_admin/admin_billing/billing_subscription_invoices',
  useRouter: () => ({ replace: routerReplace }),
}));
vi.mock('@/app/frontend_admin/admin_billing/billing_subscription_invoices/hooks/useAdminBillingSubscriptionInvoicesQueries', () => ({
  useAdminSubscriptionsQueries: () => mockedQueryState,
}));

describe('useAdminSubscriptionsLogic — invoices leaf', () => {
  beforeEach(() => {
    routerReplace.mockReset();
    currentSearch = 'page=2';
    mockedQueryState = {
      invoices: [{ id: 'inv-1' }],
      invoiceTotal: 25,
      invoiceTotalPages: 3,
      invoicesStatus: 'success',
      invoicesError: null,
      retryInvoices: vi.fn(),
      status: 'success',
      isPending: false,
    };
  });

  it('uses the URL query as invoice page state and writes page changes back to the URL', () => {
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    expect(result.current.currentInvoicePage).toBe(2);
    expect(result.current.invoices).toEqual([{ id: 'inv-1' }]);
    result.current.setCurrentInvoicePage(3);
    expect(routerReplace).toHaveBeenCalledWith('/frontend_admin/admin_billing/billing_subscription_invoices?page=3', { scroll: false });
  });

  it('removes page param when navigating back to page 1', () => {
    const { result } = renderHook(() => useAdminSubscriptionsLogic());
    result.current.setCurrentInvoicePage(1);
    expect(routerReplace).toHaveBeenCalledWith('/frontend_admin/admin_billing/billing_subscription_invoices', { scroll: false });
  });

  it('clamps out-of-range invoice page down to invoiceTotalPages', () => {
    currentSearch = 'page=9';
    renderHook(() => useAdminSubscriptionsLogic());
    expect(routerReplace).toHaveBeenCalledWith('/frontend_admin/admin_billing/billing_subscription_invoices?page=3', { scroll: false });
  });
});
