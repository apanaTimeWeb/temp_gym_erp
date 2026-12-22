import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import * as moduleUnderTest from '@/app/frontend_manager/manager_dashboard/dashboard_overview/hooks/useManagerDashboardOverviewQueries';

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

describe('useManagerDashboardOverviewQueries co-located hook contract', () => {
  beforeEach(() => {
    queryConfigs.length = 0;
  });

  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useDashboardStatsQuery).toBe('function');
  });

  it('scopes query key by tenant/branch/user and blocks placeholderData across scope switches', () => {
    const { result } = renderHook(() => moduleUnderTest.useDashboardStatsQuery({ range: 'this_month' }));
    expect(result.current).toBeDefined();
    const config = queryConfigs[0];
    expect(config?.queryKey.slice(0, 5)).toEqual(['manager_dashboard', 'overview', 't1', 'b1', 'u1']);
    const sentinel = { totalMembers: 10 };
    expect(
      config?.placeholderData?.(sentinel, { queryKey: ['manager_dashboard', 'overview', 't1', 'b1', 'u1', 'stats'] }),
    ).toBe(sentinel);
    expect(
      config?.placeholderData?.(sentinel, { queryKey: ['manager_dashboard', 'overview', 't1', 'b2', 'u1', 'stats'] }),
    ).toBeUndefined();
  });
});
