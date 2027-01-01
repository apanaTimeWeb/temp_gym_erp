// RESPONSIBILITY: Defines regression tests for useAdminFinancePaymentsLogic; verifies URL filtering, tenant-scoped keys, and query retries.
// DATA FLOW: test setup and controlled fixtures → owning hook → assertions and cleanup

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import { AdminFinanceApi } from '@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api';
import {
  isSamePaymentsTenantScope,
  useAdminFinanceLogic,
} from '@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsLogic';

const push = vi.fn();
const queryResults = [
  { data: { data: { payments: [{ id: 'pay-1' }], total: 1 } }, isError: false, status: 'success', refetch: vi.fn() },
  { data: { data: { revenue: 1000, expenses: 300, netProfit: 700 } }, isError: false, status: 'success', refetch: vi.fn() },
];

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/frontend_admin/admin_finance/finance_payments',
  useSearchParams: () => new URLSearchParams('branchId=branch-1&page=2&search=upi'),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: { id: 'admin-1', tenantId: 'tenant-1' } }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payments/hooks/useAdminFinancePaymentsDebounce', () => ({
  useAdminFinanceDebounce: vi.fn((value: string) => value),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_payments/api/admin_finance_payments_api', () => ({
  AdminFinanceApi: { fetchPayments: vi.fn(), fetchSummary: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  let index = 0;
  vi.mocked(useQuery).mockImplementation(() => queryResults[index++] as never);
  vi.mocked(AdminFinanceApi.fetchPayments).mockResolvedValue({ data: queryResults[0].data?.data } as never);
  vi.mocked(AdminFinanceApi.fetchSummary).mockResolvedValue({ data: queryResults[1].data?.data } as never);
});

describe('useAdminFinanceLogic', () => {
  it('maps payment and summary server state into the view model with tenant-scoped query keys', () => {
    const { result } = renderHook(() => useAdminFinanceLogic());

    expect(result.current.payments).toEqual([{ id: 'pay-1' }]);
    expect(result.current.totalPayments).toBe(1);
    expect(result.current.summary?.netProfit).toBe(700);
    expect(vi.mocked(useQuery).mock.calls[0][0].queryKey).toContainEqual({ tenantId: 'tenant-1', userId: 'admin-1' });
    expect(vi.mocked(useQuery).mock.calls[1][0].queryKey).toContainEqual({ tenantId: 'tenant-1', userId: 'admin-1' });
  });

  it('resets the page when method filter changes', () => {
    const { result } = renderHook(() => useAdminFinanceLogic());
    act(() => result.current.setMethodFilter('UPI'));

    expect(push).toHaveBeenCalledWith(expect.stringContaining('method=UPI'), { scroll: false });
    expect(push).toHaveBeenCalledWith(expect.stringContaining('page=1'), { scroll: false });
  });

  it('keeps query failures separate and exposes retry for each active resource', async () => {
    const paymentRefetch = vi.fn().mockResolvedValue(undefined);
    const summaryRefetch = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useQuery)
      .mockImplementationOnce(() => ({ data: undefined, isError: true, status: 'error', error: new Error('payments unavailable'), refetch: paymentRefetch }) as never)
      .mockImplementationOnce(() => ({ data: queryResults[1].data, isError: false, status: 'success', error: null, refetch: summaryRefetch }) as never);

    const { result } = renderHook(() => useAdminFinanceLogic());
    expect(result.current.paymentsStatus).toBe('error');
    expect(result.current.summaryStatus).toBe('success');
    expect(result.current.isError).toBe(true);

    await act(async () => {
      await result.current.loadAll();
    });
    expect(paymentRefetch).toHaveBeenCalledTimes(1);
    expect(summaryRefetch).toHaveBeenCalledTimes(1);
  });
});

describe('isSamePaymentsTenantScope', () => {
  it('allows placeholder reuse only when tenantId and userId match queryKey[2]', () => {
    expect(
      isSamePaymentsTenantScope(
        ['admin_finance', 'payments', { tenantId: 'tenant-1', userId: 'admin-1' }, 'payments'],
        { tenantId: 'tenant-1', userId: 'admin-1' },
      ),
    ).toBe(true);
    expect(
      isSamePaymentsTenantScope(
        ['admin_finance', 'payments', { tenantId: 'tenant-1', userId: 'admin-1' }, 'payments'],
        { tenantId: 'tenant-2', userId: 'admin-1' },
      ),
    ).toBe(false);
    expect(
      isSamePaymentsTenantScope(
        ['admin_finance', 'payments', { tenantId: 'tenant-1', userId: 'admin-1' }, 'payments'],
        { tenantId: 'tenant-1', userId: 'admin-2' },
      ),
    ).toBe(false);
    expect(isSamePaymentsTenantScope(['admin_finance', 'payments'], { tenantId: 'tenant-1', userId: 'admin-1' })).toBe(false);
    expect(isSamePaymentsTenantScope(undefined, { tenantId: 'tenant-1', userId: 'admin-1' })).toBe(false);
  });
});
