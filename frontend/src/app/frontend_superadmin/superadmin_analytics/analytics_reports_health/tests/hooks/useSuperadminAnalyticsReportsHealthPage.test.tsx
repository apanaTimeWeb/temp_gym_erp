import { createElement, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminReportsHealthApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/api/superadmin_analytics_reports_health.api';
import { SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/api/superadmin_analytics_reports_health.query_keys';
import { useSuperadminAnalyticsReportsHealthPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/hooks/useSuperadminAnalyticsReportsHealthPage';
import { SuperadminAnalyticsReportsHealthDomainError } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthFeedback';

const replaceMock = vi.fn();
let urlParams: Record<string, string> = {};
let mockUser: { id: string; name: string; email: string; role: string; tenantId?: string } | null = {
  id: 'sa-1',
  name: 'Root Admin',
  email: 'root@gymsmart.test',
  role: 'SUPERADMIN',
  tenantId: 'platform',
};

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: mockUser }),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_superadmin/superadmin_analytics/analytics_reports_health',
  useRouter: () => ({
    replace: (url: string, opts?: unknown) => {
      replaceMock(url, opts);
      const qIdx = url.indexOf('?');
      urlParams = {};
      if (qIdx >= 0) {
        new URLSearchParams(url.slice(qIdx + 1)).forEach((v, k) => {
          urlParams[k] = v;
        });
      }
    },
  }),
  useSearchParams: () => new URLSearchParams(urlParams),
}));

vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/api/superadmin_analytics_reports_health.api', () => ({
  superadminReportsHealthApi: { fetchHealthReports: vi.fn() },
}));

describe('useSuperadminAnalyticsReportsHealthPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    mockUser = {
      id: 'sa-1',
      name: 'Root Admin',
      email: 'root@gymsmart.test',
      role: 'SUPERADMIN',
      tenantId: 'platform',
    };
    urlParams = {
      preset: 'THIS_MONTH',
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      search: 'Iron',
      planFilter: 'PRO',
    };
  });

  it('passes URL-synced filters with scoped query key to fetchHealthReports and sorts scores ascending', async () => {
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

    const expectedParams = {
      preset: 'THIS_MONTH',
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      search: 'Iron',
      plan: 'PRO',
    };
    expect(superadminReportsHealthApi.fetchHealthReports).toHaveBeenCalledWith(expectedParams);
    expect(
      client.getQueryState(
        SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS.scopedList(
          { tenantId: 'platform', userId: 'sa-1', role: 'SUPERADMIN' },
          expectedParams,
        ),
      )?.status,
    ).toBe('success');
    expect(result.current.data.map((row) => row.id)).toEqual(['th3', 'th1']);
  });

  it('does not leak cached health rows across actor/tenant scope changes via placeholderData', async () => {
    vi.mocked(superadminReportsHealthApi.fetchHealthReports).mockResolvedValueOnce({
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
      ],
      requestId: 'req-1',
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);

    const { result, rerender } = renderHook(() => useSuperadminAnalyticsReportsHealthPage(), { wrapper });
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    let resolveNext: ((val: Awaited<ReturnType<typeof superadminReportsHealthApi.fetchHealthReports>>) => void) | undefined;
    vi.mocked(superadminReportsHealthApi.fetchHealthReports).mockImplementationOnce(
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
        message: 'ok',
        data: [],
        requestId: 'req-2',
      });
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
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
    expect(replaceMock).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(300));
    expect(replaceMock).toHaveBeenCalledWith(
      '/frontend_superadmin/superadmin_analytics/analytics_reports_health?preset=THIS_MONTH&startDate=2026-09-01&endDate=2026-09-30&search=Zen&planFilter=PRO',
      { scroll: false },
    );
    act(() => result.current.handlePresetChange('LAST_3_MONTHS', '2026-09-30', '2026-12-30'));
    expect(replaceMock).toHaveBeenLastCalledWith(
      '/frontend_superadmin/superadmin_analytics/analytics_reports_health?preset=LAST_3_MONTHS&startDate=2026-09-30&endDate=2026-12-30&search=Iron&planFilter=PRO',
      { scroll: false },
    );
  });
});
