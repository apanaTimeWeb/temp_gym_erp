// RESPONSIBILITY: Defines regression tests for useAdminFinanceExpensesLogic; verifies URL filtering, pagination normalization, and tenant-scoped query orchestration.
// DATA FLOW: test setup and controlled fixtures → owning hook → assertions and cleanup

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useQuery } from '@tanstack/react-query';
import { AdminFinanceApi } from '@/app/frontend_admin/admin_finance/finance_expenses/api/admin_finance_expenses_api';
import { isSameExpensesTenantScope, useAdminFinanceLogic } from '@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesLogic';

const push = vi.fn();
const routeQuery = vi.hoisted(() => ({ value: 'branchId=branch-1&page=2&search=upi' }));
const queryResults = [
  { data: { data: { revenue: 1000, expenses: 300, netProfit: 700 } }, isError: false, status: 'success', refetch: vi.fn() },
  { data: { data: { expenses: [{ id: 'exp-1' }], total: 1, totalAmount: 300 } }, isError: false, status: 'success', refetch: vi.fn() },
];

vi.mock('@tanstack/react-query', () => ({ useQuery: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => '/frontend_admin/admin_finance/finance_expenses',
  useSearchParams: () => new URLSearchParams(routeQuery.value),
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: { id: 'admin-1', tenantId: 'tenant-1' } }),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/hooks/useAdminFinanceExpensesDebounce', () => ({
  useAdminFinanceDebounce: vi.fn((value: string) => value),
}));
vi.mock('@/app/frontend_admin/admin_finance/finance_expenses/api/admin_finance_expenses_api', () => ({
  AdminFinanceApi: { fetchSummary: vi.fn(), fetchExpenses: vi.fn() },
}));

beforeEach(() => {
  vi.clearAllMocks();
  routeQuery.value = 'branchId=branch-1&page=2&search=upi';
  let index = 0;
  vi.mocked(useQuery).mockImplementation(() => queryResults[index++] as never);
  vi.mocked(AdminFinanceApi.fetchSummary).mockResolvedValue({ data: queryResults[0].data?.data } as never);
  vi.mocked(AdminFinanceApi.fetchExpenses).mockResolvedValue({ data: queryResults[1].data?.data } as never);
});

describe('useAdminFinanceLogic', () => {
  it('maps summary and expense server state into the view model with tenant-scoped query keys', () => {
    const { result } = renderHook(() => useAdminFinanceLogic());

    expect(result.current.expenses).toEqual([{ id: 'exp-1' }]);
    expect(result.current.totalExpenseAmount).toBe(300);
    expect(result.current.summary?.netProfit).toBe(700);
    expect(vi.mocked(useQuery).mock.calls[0][0].queryKey).toContainEqual({ tenantId: 'tenant-1', userId: 'admin-1' });
    expect(vi.mocked(useQuery).mock.calls[1][0].queryKey).toContainEqual({ tenantId: 'tenant-1', userId: 'admin-1' });
  });

  it('resets the expense page when the expense category changes', () => {
    const { result } = renderHook(() => useAdminFinanceLogic());
    act(() => result.current.setExpenseCategory('Rent'));

    expect(push).toHaveBeenCalledWith(expect.stringContaining('expenseCategory=Rent'), { scroll: false });
    expect(push).toHaveBeenCalledWith(expect.stringContaining('expensePage=1'), { scroll: false });
  });

  it.each(['NaN', 'Infinity', '2.5', '9007199254740992', '1e3', '01'])('normalizes invalid expensePage=%s', (unsafe) => {
    routeQuery.value = `expensePage=${unsafe}&expenseCategory=UnknownCategory`;
    const { result } = renderHook(() => useAdminFinanceLogic());
    expect(result.current.expensePage).toBe(1);
    expect(result.current.expenseCategory).toBe('All');
    expect(vi.mocked(useQuery).mock.calls[1][0].enabled).toBeUndefined();
  });

  it('preserves valid expense category and positive integer pagination', () => {
    routeQuery.value = 'expensePage=3&expenseCategory=Rent';
    const { result } = renderHook(() => useAdminFinanceLogic());
    expect(result.current.expensePage).toBe(3);
    expect(result.current.expenseCategory).toBe('Rent');
    act(() => result.current.setExpensePage(Number.POSITIVE_INFINITY));
    expect(push).toHaveBeenCalledWith(expect.stringContaining('expensePage=1'), { scroll: false });
  });

  it('refetches both summary and expenses on loadAll when date range is valid', async () => {
    const summaryRefetch = vi.fn().mockResolvedValue(undefined);
    const expenseRefetch = vi.fn().mockResolvedValue(undefined);
    vi.mocked(useQuery)
      .mockImplementationOnce(() => ({ data: queryResults[0].data, isError: false, status: 'success', error: null, refetch: summaryRefetch }) as never)
      .mockImplementationOnce(() => ({ data: queryResults[1].data, isError: false, status: 'success', error: null, refetch: expenseRefetch }) as never);

    const { result } = renderHook(() => useAdminFinanceLogic());
    await act(async () => {
      await result.current.loadAll();
    });
    expect(summaryRefetch).toHaveBeenCalledTimes(1);
    expect(expenseRefetch).toHaveBeenCalledTimes(1);
  });

  it('restricts placeholderData reuse strictly to the same tenant and user scope', () => {
    const prevKey = ['admin_finance', 'expenses', { tenantId: 'tenant-1', userId: 'admin-1' }, 'expenses', {}];
    expect(isSameExpensesTenantScope(prevKey, { tenantId: 'tenant-1', userId: 'admin-1' })).toBe(true);
    expect(isSameExpensesTenantScope(prevKey, { tenantId: 'tenant-2', userId: 'admin-1' })).toBe(false);
    expect(isSameExpensesTenantScope(prevKey, { tenantId: 'tenant-1', userId: 'admin-2' })).toBe(false);
    expect(isSameExpensesTenantScope(undefined, { tenantId: 'tenant-1', userId: 'admin-1' })).toBe(false);
  });
});
