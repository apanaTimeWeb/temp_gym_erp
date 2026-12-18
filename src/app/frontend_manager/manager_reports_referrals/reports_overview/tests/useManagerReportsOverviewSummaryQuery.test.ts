import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerReportsOverviewApi } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.api';
import * as moduleUnderTest from '@/app/frontend_manager/manager_reports_referrals/reports_overview/hooks/useManagerReportsOverviewSummaryQuery';

const queryConfigs = vi.hoisted(() => [] as Array<{ queryFn: () => Promise<unknown>; staleTime?: number; gcTime?: number; placeholderData?: unknown }>);

vi.mock('@tanstack/react-query', () => ({
  useQuery: vi.fn((config: { queryFn: () => Promise<unknown>; staleTime?: number; gcTime?: number; placeholderData?: unknown }) => {
    queryConfigs.push(config);
    return { data: undefined, isPending: false, isError: false, error: null };
  }),
}));

describe('useManagerReportsOverviewSummaryQuery co-located hook contract', () => {
  it('exports the expected callable hook', () => {
    expect(typeof moduleUnderTest.useManagerReportsOverviewSummaryQuery).toBe('function');
  });

  it('configures staleTime/gcTime/placeholderData and throws ManagerInfrastructureDomainError on !response.success', async () => {
    queryConfigs.length = 0;
    renderHook(() => moduleUnderTest.useManagerReportsOverviewSummaryQuery('this_month'));
    expect(queryConfigs).toHaveLength(1);
    expect(queryConfigs[0]?.staleTime).toBe(60_000);
    expect(queryConfigs[0]?.gcTime).toBe(300_000);
    expect(typeof queryConfigs[0]?.placeholderData).toBe('function');

    const spy = vi.spyOn(ManagerReportsOverviewApi, 'fetchReportsSummary').mockResolvedValueOnce({ success: false, message: 'Summary unavailable', data: null });
    await expect(queryConfigs[0]?.queryFn()).rejects.toThrow(ManagerInfrastructureDomainError);
    spy.mockRestore();
  });
});
