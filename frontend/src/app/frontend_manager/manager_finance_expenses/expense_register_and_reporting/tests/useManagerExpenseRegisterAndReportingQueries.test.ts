import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_finance_expenses/expense_register_and_reporting/hooks/useManagerExpenseRegisterAndReportingQueries';

const { queryConfigs } = vi.hoisted(() => ({
  queryConfigs: [] as Array<{
    queryKey: readonly unknown[];
    placeholderData?: (prev: unknown, prevQuery?: { queryKey: readonly unknown[] }) => unknown;
  }>,
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u1', tenantId: 't1', branchId: 'b1' },
  }),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: (typeof queryConfigs)[number]) => {
    queryConfigs.push(config);
    return { data: undefined, isPending: false, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() };
  }),
}));

describe('useManagerExpenseRegisterAndReportingQueries co-located hook contract', () => {
  beforeEach(() => {
    queryConfigs.length = 0;
  });

  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useExpensesListQuery).toBe('function');
  });

  it('scopes list key by tenant/branch/user and guards placeholderData across scopes', () => {
    const { result } = renderHook(() => moduleUnderTest.useExpensesListQuery({ page: '1' }));
    expect(result.current).toBeDefined();
    const config = queryConfigs[0];
    expect(config?.queryKey.slice(0, 5)).toEqual(['manager_expenses', 'scoped', 't1', 'b1', 'u1']);
    const sentinel = { expenses: [], total: 0, page: 1, limit: 10 };
    expect(
      config?.placeholderData?.(sentinel, { queryKey: ['manager_expenses', 'scoped', 't1', 'b1', 'u1', 'list'] }),
    ).toBe(sentinel);
    expect(
      config?.placeholderData?.(sentinel, { queryKey: ['manager_expenses', 'scoped', 't1', 'b2', 'u1', 'list'] }),
    ).toBeUndefined();
  });
});
