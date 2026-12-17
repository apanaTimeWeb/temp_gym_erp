import { createElement, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminReportsCancellationsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.api';
import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.query_keys';
import { useSuperadminAnalyticsReportsCancellationsPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/hooks/useSuperadminAnalyticsReportsCancellationsPage';

let params: Record<string, string> = {};
const setParamMock = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/hooks/useUrlState', () => ({
  useUrlState: () => ({
    getParam: (key: string, fallback = '') => params[key] ?? fallback,
    setParam: (key: string, value: string) => {
      params[key] = value;
      setParamMock(key, value);
    },
  }),
}));
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: (val: string) => val }));
vi.mock(
  '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.api',
  () => ({
    superadminReportsCancellationsApi: {
      fetchCancellationsData: vi.fn(),
    },
  }),
);

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

describe('useSuperadminAnalyticsReportsCancellationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    params = {};
    vi.mocked(superadminReportsCancellationsApi.fetchCancellationsData).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [
        {
          id: 'ch-1',
          gymName: 'Power Gym',
          ownerName: 'Bob Builder',
          plan: 'Enterprise',
          cancelledAt: '2026-09-15',
          reason: 'Too expensive',
          mrr: 1500000,
          daysActive: 650,
        },
      ],
      requestId: 'req-1',
    });
  });

  it('passes normalized URL filters to fetchCancellationsData and resets on clearFilters', async () => {
    params = { search: 'Power', planFilter: 'ENTERPRISE', preset: 'LAST_MONTH' };
    const { result } = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isPending).toBe(false));

    const expectedParams = { preset: 'LAST_MONTH', search: 'Power', plan: 'ENTERPRISE' };
    expect(superadminReportsCancellationsApi.fetchCancellationsData).toHaveBeenCalledWith(expectedParams);
    expect(SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.list(expectedParams)).toEqual([
      'superadmin_analytics_reports_cancellations',
      'cancellations',
      'list',
      expectedParams,
    ]);

    act(() => {
      result.current.clearFilters();
    });
    expect(setParamMock).toHaveBeenCalledWith('search', '');
    expect(setParamMock).toHaveBeenCalledWith('planFilter', 'ALL');
  });

  it('surfaces backend domain res.message on ApiFailure and localized fallback on unexpected failure', async () => {
    vi.mocked(superadminReportsCancellationsApi.fetchCancellationsData).mockResolvedValueOnce({
      success: false,
      data: null,
      statusCode: 500,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'Cancellations service unavailable',
      requestId: 'req-500',
    });
    const hook1 = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(hook1.result.current.isError).toBe(true));
    expect(hook1.result.current.errorMessage).toBe('Cancellations service unavailable');

    vi.mocked(superadminReportsCancellationsApi.fetchCancellationsData).mockRejectedValueOnce(new Error('ECONNRESET'));
    const hook2 = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(hook2.result.current.isError).toBe(true));
    expect(hook2.result.current.errorMessage).toBe('errors.unexpected');
  });
});
