import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerReportsOverviewApi } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.api';
import { ManagerReportsOverviewQueryKeys } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.query_keys';
import * as moduleUnderTest from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewSummaryQuery';
import { ManagerReportsOverviewDomainError } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewDomainError';

const queryConfigs = vi.hoisted(
  () =>
    [] as Array<{
      queryKey: readonly unknown[];
      queryFn: () => Promise<unknown>;
      staleTime?: number;
      gcTime?: number;
      placeholderData?: (previousData: unknown, previousQuery?: { queryKey?: readonly unknown[] }) => unknown;
    }>,
);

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
      return { data: undefined, isPending: false, isError: false, error: null };
    },
  ),
}));

describe('useManagerReportsOverviewSummaryQuery co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerReportsOverviewSummaryQuery).toBe('function');
  });

  it('configures scoped queryKey, staleTime/gcTime, guarded placeholderData, and throws ManagerReportsOverviewDomainError on !response.success', async () => {
    queryConfigs.length = 0;
    renderHook(() => moduleUnderTest.useManagerReportsOverviewSummaryQuery('this_month'));
    expect(queryConfigs).toHaveLength(1);
    const config = queryConfigs[0];
    expect(config?.staleTime).toBe(60_000);
    expect(config?.gcTime).toBe(300_000);
    expect(config?.queryKey).toEqual(
      ManagerReportsOverviewQueryKeys.summary(
        { range: 'this_month' },
        { tenantId: 'tenant-1', branchId: null, userId: 'user-1' },
      ),
    );

    const sentinel = { kpis: { totalRevenue: 1 } };
    expect(config?.placeholderData?.(sentinel, { queryKey: config.queryKey })).toBe(sentinel);
    expect(
      config?.placeholderData?.(sentinel, {
        queryKey: ManagerReportsOverviewQueryKeys.summary(
          { range: 'this_month' },
          { tenantId: 'tenant-2', branchId: null, userId: 'user-1' },
        ),
      }),
    ).toBeUndefined();

    const spy = vi.spyOn(ManagerReportsOverviewApi, 'fetchReportsSummary').mockResolvedValueOnce({
      success: false,
      message: 'Summary unavailable',
      data: null,
      errorCode: 'SERVICE_UNAVAILABLE',
      statusCode: 503,
      requestId: '00000000-0000-4000-8000-000000000001',
    });
    await expect(config?.queryFn()).rejects.toThrow(ManagerReportsOverviewDomainError);
    spy.mockRestore();
  });
});
