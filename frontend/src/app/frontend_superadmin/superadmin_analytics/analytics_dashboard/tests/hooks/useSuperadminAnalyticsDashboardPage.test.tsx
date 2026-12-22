import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { useSearchParams } from 'next/navigation';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { analyticsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard.api';
import { SUPERADMIN_ANALYTICS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard.query_keys';
import { useSuperadminAnalyticsDashboardPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/hooks/useSuperadminAnalyticsDashboardPage';
import { SuperadminAnalyticsFormatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/utils/SuperadminAnalyticsDashboardFormatCurrency';

import type { ReadonlyURLSearchParams } from 'next/navigation';
import type { ReactNode } from 'react';

vi.mock('next/navigation', () => ({ useSearchParams: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u-1', name: 'SA', email: 'sa@example.test', role: 'SUPERADMIN', tenantId: 't-1' },
  }),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard.api',
  () => ({
    analyticsApi: { fetchRevenueMetrics: vi.fn() },
  }),
);

const asSearchParams = (qs: string) => new URLSearchParams(qs) as unknown as ReadonlyURLSearchParams;

const metrics = {
  mrr: 15000000,
  arr: 180000000,
  cancellationRate: 2.5,
  ltv: 50000,
  cac: 2000,
  currency: 'INR',
  activeTenants: 125,
  arpu: 1200,
  mrrDeltaPercent: 5.2,
  arrDeltaPercent: 12.5,
  cancellationDeltaPercent: -0.5,
};
const monthly = [{ month: 'Jan', mrr: 10000000, tenantCount: 100, cancelledCount: 2 }];

describe('useSuperadminAnalyticsDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useSearchParams).mockReturnValue(asSearchParams('range=this_month'));
  });

  it('calls the API facade method, scopes query key, and exposes metrics and monthly records', async () => {
    vi.mocked(analyticsApi.fetchRevenueMetrics).mockResolvedValue({
      success: true,
      message: 'ok',
      data: { metrics, monthly, planRevenue: [] },
      requestId: 'req-1',
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminAnalyticsDashboardPage(), { wrapper });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.isError).toBe(false);
    expect(result.current.metrics).toMatchObject({ currency: 'INR', mrr: 15000000 });
    expect(result.current.monthlyData).toEqual(monthly);
    expect(analyticsApi.fetchRevenueMetrics).toHaveBeenCalledWith({ timeRange: 'this_month' });
    expect(
      client.getQueryState(
        SUPERADMIN_ANALYTICS_QUERY_KEYS.scopedByRange(
          { tenantId: 't-1', userId: 'u-1' },
          'this_month',
          '',
          '',
        ),
      )?.status,
    ).toBe('success');
  });

  it('does not issue an API request for malformed or inverted custom bounds', async () => {
    vi.mocked(useSearchParams).mockReturnValue(
      asSearchParams('range=custom&startDate=2026-10-20&endDate=2026-10-10'),
    );
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useSuperadminAnalyticsDashboardPage(), { wrapper });
    expect(result.current.isPending).toBe(false);
    expect(result.current.isError).toBe(true);
    expect(result.current.error).toBe('ui.analytics_custom_range_invalid');
    expect(analyticsApi.fetchRevenueMetrics).not.toHaveBeenCalled();
  });

  it('surfaces safe 4xx domain res.message, masks 5xx/SQL errors, and falls back on unexpected errors', async () => {
    vi.mocked(analyticsApi.fetchRevenueMetrics).mockResolvedValueOnce({
      success: false,
      data: null,
      statusCode: StatusCodes.FORBIDDEN,
      errorCode: 'FORBIDDEN',
      message: 'Insufficient analytics permissions',
      requestId: 'req-403',
    });
    const client1 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper1 = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client1}>{children}</QueryClientProvider>
    );
    const hook1 = renderHook(() => useSuperadminAnalyticsDashboardPage(), { wrapper: wrapper1 });
    await waitFor(() => expect(hook1.result.current.isError).toBe(true));
    expect(hook1.result.current.error).toBe('Insufficient analytics permissions');

    vi.mocked(analyticsApi.fetchRevenueMetrics).mockResolvedValueOnce({
      success: false,
      data: null,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'PrismaClientKnownRequestError: SQL failure',
      requestId: 'req-500',
    });
    const client2 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper2 = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client2}>{children}</QueryClientProvider>
    );
    const hook2 = renderHook(() => useSuperadminAnalyticsDashboardPage(), { wrapper: wrapper2 });
    await waitFor(() => expect(hook2.result.current.isError).toBe(true));
    expect(hook2.result.current.error).toBe('ui.action_failed_retry');

    vi.mocked(analyticsApi.fetchRevenueMetrics).mockRejectedValueOnce(new Error('Raw socket reset'));
    const client3 = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper3 = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client3}>{children}</QueryClientProvider>
    );
    const hook3 = renderHook(() => useSuperadminAnalyticsDashboardPage(), { wrapper: wrapper3 });
    await waitFor(() => expect(hook3.result.current.isError).toBe(true));
    expect(hook3.result.current.error).toBe('errors.unexpected');

    expect(SuperadminAnalyticsFormatCurrency(1250, ' inr ', 'en-IN')).toContain('12.50');
  });
});
