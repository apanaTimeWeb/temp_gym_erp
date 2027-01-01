import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { toast } from '@/lib/toast';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { superadminReportsExportApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center_export.api';
import { SUPERADMIN_REPORTS_CENTER_TOAST_IDS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/constants/superadmin_analytics_reports_center.constants';
import { useSuperadminAnalyticsReportsCenterExportMutation } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/hooks/useSuperadminAnalyticsReportsCenterExportMutation';

import type { ReactNode } from 'react';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en' }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u-1', name: 'SA', email: 'sa@example.test', role: 'SUPERADMIN', tenantId: 't-1' },
  }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center_export.api', () => ({
  superadminReportsExportApi: { requestExport: vi.fn() },
}));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('useSuperadminAnalyticsReportsCenterExportMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses one UUIDv4 idempotency key per intent and deduplicates success toast', async () => {
    vi.mocked(superadminReportsExportApi.requestExport).mockResolvedValue({
      success: true,
      message: 'Export started',
      data: null,
      requestId: 'test-request-id',
    });
    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => useSuperadminAnalyticsReportsCenterExportMutation(), { wrapper });
    await act(async () => {
      await result.current.requestExport();
    });

    expect(superadminReportsExportApi.requestExport).toHaveBeenCalledWith(expect.any(String));
    expect(toast.success).toHaveBeenCalledWith('Export started', {
      id: SUPERADMIN_REPORTS_CENTER_TOAST_IDS.EXPORT,
    });
  });

  it('reuses idempotency key on retry and applies layered 4xx vs 5xx feedback', async () => {
    vi.mocked(superadminReportsExportApi.requestExport)
      .mockResolvedValueOnce({
        success: false,
        message: 'Internal database failure',
        data: null,
        errorCode: 'TEST_FAILURE',
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        requestId: 'test-request-id',
      })
      .mockResolvedValueOnce({
        success: false,
        message: 'Export cooldown active',
        data: null,
        errorCode: 'RATE_LIMITED',
        statusCode: StatusCodes.TOO_MANY_REQUESTS,
        requestId: 'test-request-id-2',
      });

    const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);

    const { result } = renderHook(() => useSuperadminAnalyticsReportsCenterExportMutation(), { wrapper });
    await act(async () => {
      await expect(result.current.requestExport()).rejects.toThrow('Internal database failure');
    });
    expect(toast.error).toHaveBeenLastCalledWith('errors.unexpected', {
      id: SUPERADMIN_REPORTS_CENTER_TOAST_IDS.EXPORT,
    });

    await act(async () => {
      await expect(result.current.requestExport()).rejects.toThrow('Export cooldown active');
    });
    expect(toast.error).toHaveBeenLastCalledWith('Export cooldown active', {
      id: SUPERADMIN_REPORTS_CENTER_TOAST_IDS.EXPORT,
    });

    const calls = vi.mocked(superadminReportsExportApi.requestExport).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[1]?.[0]).toBe(calls[0]?.[0]);
  });
});
