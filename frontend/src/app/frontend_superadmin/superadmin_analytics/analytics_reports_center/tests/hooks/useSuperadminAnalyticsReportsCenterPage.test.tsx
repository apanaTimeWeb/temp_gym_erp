import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { superadminReportsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center.api';
import { SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center.query_keys';
import { useSuperadminAnalyticsReportsCenterPage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterPage';
import { formatCurrency } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterFormatCurrency';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u-1', name: 'SA', email: 'sa@example.test', role: 'SUPERADMIN', tenantId: 't-1' },
  }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center.api', () => ({ superadminReportsApi: { fetchRevenueData: vi.fn(), fetchCancellationsData: vi.fn(), fetchHealthData: vi.fn() } }));

describe('useSuperadminAnalyticsReportsCenterPage', () => {
  it('treats a resolved 5xx ApiFailure envelope as a masked query error', async () => {
    vi.mocked(superadminReportsApi.fetchRevenueData).mockResolvedValue({ success: false, message: 'Prisma SQL error', data: null, errorCode: 'TEST_FAILURE', statusCode: StatusCodes.INTERNAL_SERVER_ERROR, requestId: 'test-request-id' });
    vi.mocked(superadminReportsApi.fetchCancellationsData).mockResolvedValue({ success: true, message: 'ok', data: [], requestId: 'test-request-id' });
    vi.mocked(superadminReportsApi.fetchHealthData).mockResolvedValue({ success: true, message: 'ok', data: [], requestId: 'test-request-id' });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(() => useSuperadminAnalyticsReportsCenterPage({ preset: 'THIS_MONTH' }), { wrapper });
    await waitFor(() => expect(result.current.revenue.isError).toBe(true));
    expect(result.current.revenue.data).toBeUndefined();
    expect(result.current.revenue.error?.message).toBe('Failed to load revenue report');
  });

  it('keeps revenue, cancellation, and health requests on scoped keys with URL-derived parameters', async () => {
    const response = { success: true as const, message: 'ok', data: [], requestId: 'test-request-id' };
    vi.mocked(superadminReportsApi.fetchRevenueData).mockResolvedValue(response);
    vi.mocked(superadminReportsApi.fetchCancellationsData).mockResolvedValue(response);
    vi.mocked(superadminReportsApi.fetchHealthData).mockResolvedValue(response);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const params = { preset: 'THIS_MONTH', startDate: '2026-01-01', endDate: '2026-01-31', search: 'gym', plan: 'PRO' };
    const revenueParams = { preset: 'THIS_MONTH', startDate: '2026-01-01', endDate: '2026-01-31' };
    const { result } = renderHook(() => useSuperadminAnalyticsReportsCenterPage(params), { wrapper });
    await waitFor(() => expect(result.current.health.isPending).toBe(false));
    expect(superadminReportsApi.fetchRevenueData).toHaveBeenCalledWith(revenueParams);
    expect(superadminReportsApi.fetchCancellationsData).toHaveBeenCalledWith(params);
    expect(superadminReportsApi.fetchHealthData).toHaveBeenCalledWith(params);
    expect(
      client.getQueryState(
        SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS.scopedRevenue({ tenantId: 't-1', userId: 'u-1' }, revenueParams),
      )?.status,
    ).toBe('success');
    expect(formatCurrency(1250, ' inr ', 'en-IN')).toContain('12.50');
  });
});
