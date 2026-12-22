import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import { ManagerSalesOverviewApi } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.api';
import { ManagerSalesOverviewQueryKeys } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.query_keys';
import * as moduleUnderTest from '@/app/frontend_manager/manager_sales_billing/sales_overview/hooks/useManagerSalesOverviewQueries';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewLocalDomainError';

const { queryConfigs, mutationConfigs } = vi.hoisted(() => ({
  queryConfigs: [] as Array<{
    queryKey: readonly unknown[];
    queryFn: () => Promise<unknown>;
    staleTime?: number;
    gcTime?: number;
    placeholderData?: (previousData: unknown, previousQuery?: { queryKey?: readonly unknown[] }) => unknown;
  }>,
  mutationConfigs: [] as unknown[],
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
}));

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'user-1', tenantId: 'tenant-1', role: 'MANAGER' },
  }),
}));

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn(
    (config: {
      queryKey: readonly unknown[];
      queryFn: () => Promise<unknown>;
      staleTime?: number;
      gcTime?: number;
      placeholderData?: (previousData: unknown, previousQuery?: { queryKey?: readonly unknown[] }) => unknown;
    }) => {
      queryConfigs.push(config);
      return { data: undefined, isPending: false, isLoading: false, isFetching: false, isError: false, error: null, refetch: vi.fn() };
    },
  ),
  useMutation: vi.fn((config: unknown) => {
    mutationConfigs.push(config);
    return { mutate: vi.fn(), mutateAsync: vi.fn().mockResolvedValue({ success: true, message: 'Test mutation succeeded', data: null }), isPending: false, isSuccess: false, isError: false, error: null };
  }),
  useQueryClient: vi.fn(() => ({ invalidateQueries: vi.fn(), setQueryData: vi.fn(), getQueryData: vi.fn() })),
  useIsMutating: vi.fn(() => 0),
}));

describe('useManagerSalesOverviewQueries co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useSalesOverviewQuery).toBe('function');
  });

  it('configures scoped queryKey, staleTime/gcTime, guarded placeholderData, and throws ManagerInfrastructureDomainError on API failure', async () => {
    queryConfigs.length = 0;
    const { result } = renderHook(() => moduleUnderTest.useSalesOverviewQuery({}));
    expect(result.current).toBeDefined();
    expect(queryConfigs.length + mutationConfigs.length).toBeGreaterThan(0);
    const config = queryConfigs[0];
    expect(config?.staleTime).toBe(60_000);
    expect(config?.gcTime).toBe(300_000);
    expect(config?.queryKey).toEqual(
      ManagerSalesOverviewQueryKeys.overview({}, { tenantId: 'tenant-1', branchId: null, userId: 'user-1' }),
    );

    const sentinel = [{ month: 'Jan', revenue: 100 }];
    expect(config?.placeholderData?.(sentinel, { queryKey: config.queryKey })).toBe(sentinel);
    expect(
      config?.placeholderData?.(sentinel, {
        queryKey: ManagerSalesOverviewQueryKeys.overview({}, { tenantId: 'tenant-2', branchId: null, userId: 'user-1' }),
      }),
    ).toBeUndefined();

    const spy = vi.spyOn(ManagerSalesOverviewApi, 'fetchSalesOverview').mockResolvedValueOnce({
      success: false,
      message: 'Sales API error',
      data: null,
      errorCode: 'SERVER_ERROR',
      statusCode: 500,
      requestId: 'req-1',
    });
    await expect(config?.queryFn()).rejects.toThrow(ManagerInfrastructureDomainError);
    spy.mockRestore();
  });
});
