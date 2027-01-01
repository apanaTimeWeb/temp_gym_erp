import { createElement, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminReportsCancellationsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.api';
import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.query_keys';
import { useSuperadminAnalyticsReportsCancellationsPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/hooks/useSuperadminAnalyticsReportsCancellationsPage';

let params: Record<string, string> = {};
let mockUser: { id: string; name: string; email: string; role: string; tenantId?: string } | null = {
  id: 'sa-1',
  name: 'Root Admin',
  email: 'root@gymsmart.test',
  role: 'SUPERADMIN',
  tenantId: 'platform',
};
const replaceMock = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: mockUser }),
}));
vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations',
  useRouter: () => ({
    replace: (url: string, opts?: unknown) => {
      replaceMock(url, opts);
      const qIdx = url.indexOf('?');
      params = {};
      if (qIdx >= 0) {
        new URLSearchParams(url.slice(qIdx + 1)).forEach((v, k) => {
          params[k] = v;
        });
      }
    },
  }),
  useSearchParams: () => new URLSearchParams(params),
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

function createWrapper(client?: QueryClient) {
  const qc = client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client: qc }, children);
  };
}

describe('useSuperadminAnalyticsReportsCancellationsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    params = {};
    mockUser = {
      id: 'sa-1',
      name: 'Root Admin',
      email: 'root@gymsmart.test',
      role: 'SUPERADMIN',
      tenantId: 'platform',
    };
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

  it('passes normalized URL filters to fetchCancellationsData with scoped query key and resets on clearFilters', async () => {
    params = { search: 'Power', planFilter: 'ENTERPRISE', preset: 'LAST_MONTH' };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), {
      wrapper: createWrapper(client),
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));

    const expectedParams = { preset: 'LAST_MONTH', search: 'Power', plan: 'ENTERPRISE' };
    expect(superadminReportsCancellationsApi.fetchCancellationsData).toHaveBeenCalledWith(expectedParams);
    expect(
      SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.scopedList(
        { tenantId: 'platform', userId: 'sa-1', role: 'SUPERADMIN' },
        expectedParams,
      ),
    ).toEqual([
      'superadmin_analytics_reports_cancellations',
      'cancellations',
      'platform:sa-1:SUPERADMIN',
      'list',
      expectedParams,
    ]);
    expect(
      client.getQueryState(
        SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.scopedList(
          { tenantId: 'platform', userId: 'sa-1', role: 'SUPERADMIN' },
          expectedParams,
        ),
      )?.status,
    ).toBe('success');

    act(() => {
      result.current.clearFilters();
    });
    expect(replaceMock).toHaveBeenLastCalledWith(
      '/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations?planFilter=ALL&preset=LAST_MONTH',
      { scroll: false },
    );
  });

  it('does not leak cached rows across different actor/tenant scopes via placeholderData', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result, rerender } = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), {
      wrapper: createWrapper(client),
    });
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    let resolveNext: ((val: Awaited<ReturnType<typeof superadminReportsCancellationsApi.fetchCancellationsData>>) => void) | undefined;
    vi.mocked(superadminReportsCancellationsApi.fetchCancellationsData).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveNext = resolve;
        }),
    );

    mockUser = {
      id: 'sa-2',
      name: 'Other Admin',
      email: 'other@gymsmart.test',
      role: 'SUPERADMIN',
      tenantId: 'tenant-b',
    };
    rerender();

    expect(result.current.data).toEqual([]);
    expect(result.current.isPending).toBe(true);

    act(() => {
      resolveNext?.({
        success: true,
        message: 'Loaded',
        data: [],
        requestId: 'req-2',
      });
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('masks 5xx and SQL/stack messages, preserves safe 4xx domain messages, and falls back on unexpected errors', async () => {
    vi.mocked(superadminReportsCancellationsApi.fetchCancellationsData).mockResolvedValueOnce({
      success: false,
      data: null,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'SELECT * FROM cancellations failed in prisma',
      requestId: 'req-500',
    });
    const hook1 = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(hook1.result.current.isError).toBe(true));
    expect(hook1.result.current.errorMessage).toBe('ui.reports_could_not_be_loaded_56a2a15d');

    vi.mocked(superadminReportsCancellationsApi.fetchCancellationsData).mockResolvedValueOnce({
      success: false,
      data: null,
      statusCode: StatusCodes.BAD_REQUEST,
      errorCode: 'INVALID_FILTER',
      message: 'Invalid date range selected.',
      requestId: 'req-400',
    });
    const hook2 = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(hook2.result.current.isError).toBe(true));
    expect(hook2.result.current.errorMessage).toBe('Invalid date range selected.');

    vi.mocked(superadminReportsCancellationsApi.fetchCancellationsData).mockRejectedValueOnce(new Error('ECONNRESET'));
    const hook3 = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(hook3.result.current.isError).toBe(true));
    expect(hook3.result.current.errorMessage).toBe('errors.unexpected');
  });

  it('sanitizes unsupported URL preset values back to THIS_MONTH before calling the API', async () => {
    params = { preset: 'BOGUS_PRESET' };
    const { result } = renderHook(() => useSuperadminAnalyticsReportsCancellationsPage(), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(superadminReportsCancellationsApi.fetchCancellationsData).toHaveBeenCalledWith({
      preset: 'THIS_MONTH',
    });
  });
});
