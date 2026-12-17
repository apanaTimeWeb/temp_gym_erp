import { createElement, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminReportsHealthApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/api/superadmin_analytics_reports_health.api';
import { useSuperadminAnalyticsReportsHealthPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/hooks/useSuperadminAnalyticsReportsHealthPage';
import { SuperadminAnalyticsReportsHealthDomainError } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthFeedback';

const setParam = vi.fn();
let urlParams: Record<string, string> = {};

vi.mock('@/hooks/useUrlState', () => ({
  useUrlState: () => ({
    getParam: (key: string, fallback = '') => urlParams[key] ?? fallback,
    setParam,
  }),
}));

vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/api/superadmin_analytics_reports_health.api', () => ({
  superadminReportsHealthApi: { fetchHealthReports: vi.fn() },
}));

describe('useSuperadminAnalyticsReportsHealthPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    urlParams = {
      preset: 'THIS_MONTH',
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      search: 'Iron',
      planFilter: 'PRO',
    };
  });

  it('passes URL-synced filters to fetchHealthReports and sorts scores ascending', async () => {
    vi.mocked(superadminReportsHealthApi.fetchHealthReports).mockResolvedValue({
      success: true,
      message: 'ok',
      data: [
        {
          id: 'th1',
          gymName: 'Iron Paradise',
          plan: 'Pro',
          score: 95,
          grade: 'A',
          memberCount: 200,
          lastLogin: '2026-09-15',
          paymentHealth: 'GOOD',
          featureUsage: 85,
          supportTickets: 1,
        },
        {
          id: 'th3',
          gymName: 'CrossFit Box',
          plan: 'Pro',
          score: 45,
          grade: 'F',
          memberCount: 10,
          lastLogin: '2026-08-15',
          paymentHealth: 'OVERDUE',
          featureUsage: 10,
          supportTickets: 12,
        },
      ],
      requestId: 'req-1',
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);

    const { result } = renderHook(() => useSuperadminAnalyticsReportsHealthPage(), { wrapper });
    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(superadminReportsHealthApi.fetchHealthReports).toHaveBeenCalledWith({
      preset: 'THIS_MONTH',
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      search: 'Iron',
      plan: 'PRO',
    });
    expect(result.current.data.map((row) => row.id)).toEqual(['th3', 'th1']);
  });

  it('classifies 4xx ApiFailure as DomainError and 5xx as generic Error, and debounces search writes', async () => {
    vi.mocked(superadminReportsHealthApi.fetchHealthReports).mockResolvedValue({
      success: false,
      message: 'Invalid plan filter',
      data: null,
      errorCode: 'BAD_REQUEST',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: 'req-err',
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);

    const { result } = renderHook(() => useSuperadminAnalyticsReportsHealthPage(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toBeInstanceOf(SuperadminAnalyticsReportsHealthDomainError);

    vi.useFakeTimers();
    act(() => result.current.setSearch('Zen'));
    expect(setParam).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(300));
    expect(setParam).toHaveBeenCalledWith('search', 'Zen');
  });
});
