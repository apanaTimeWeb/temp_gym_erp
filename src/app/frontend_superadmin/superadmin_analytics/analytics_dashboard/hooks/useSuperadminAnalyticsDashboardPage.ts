'use client';

// DATA FLOW: URL search params & analyticsApi.fetchRevenueMetrics() → useSuperadminAnalyticsDashboardPage → SuperadminAnalyticsDashboardMain.
// RESPONSIBILITY: Fetches revenue metrics and monthly chart data with layered backend/network error handling.

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { analyticsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard.api';
import { SUPERADMIN_ANALYTICS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard.query_keys';
import {
  hasValidAnalyticsCustomRange,
  isSuperadminAnalyticsDateRange,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/utils/SuperadminAnalyticsDashboardDateRangeUtils';

import type {
  SuperadminAnalyticsPageReturn,
  SuperadminAnalyticsTimeRange,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/types/superadmin_analytics_dashboard_page.types';

function createDashboardApiError(message: string): Error {
  const err = new Error(message);
  err.name = 'SuperadminAnalyticsDashboardApiError';
  return err;
}

/**
 * @description Executes URL-scoped analytics revenue queries and layers domain vs network error messages.
 * @dependencies Uses analyticsApi.fetchRevenueMetrics, SUPERADMIN_ANALYTICS_QUERY_KEYS, and date range validators.
 * @edge-case Halts query execution when custom date range is invalid or inverted and avoids mock data fallbacks.
 */
export function useSuperadminAnalyticsDashboardPage(): SuperadminAnalyticsPageReturn {
  const t = useTranslations('superadmin_analytics');
  const searchParams = useSearchParams();
  const rangeParam = searchParams.get('range');
  const timeRange: SuperadminAnalyticsTimeRange = isSuperadminAnalyticsDateRange(rangeParam)
    ? rangeParam
    : 'this_month';
  const customStart = searchParams.get('startDate') || '';
  const customEnd = searchParams.get('endDate') || '';
  const customRangeInvalid = timeRange === 'custom' && !hasValidAnalyticsCustomRange(customStart, customEnd);

  const { data, error: queryError, isPending, isError, refetch } = useQuery({
    queryKey: SUPERADMIN_ANALYTICS_QUERY_KEYS.byRange(timeRange, customStart, customEnd),
    enabled: !customRangeInvalid,
    queryFn: async () => {
      const response = await analyticsApi.fetchRevenueMetrics(
        timeRange === 'custom' ? { timeRange, customStart, customEnd } : { timeRange },
      );
      if (!response.success) {
        throw createDashboardApiError(response.message || t('ui.action_failed_retry'));
      }
      return response;
    },
  });

  let errorMessage: string | null = null;
  if (customRangeInvalid) {
    errorMessage = t('ui.analytics_custom_range_invalid');
  } else if (isError) {
    if (queryError instanceof Error && queryError.name === 'SuperadminAnalyticsDashboardApiError') {
      errorMessage = queryError.message;
    } else {
      errorMessage =
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? t('errors.network')
          : t('errors.unexpected');
    }
  }

  return {
    metrics: customRangeInvalid ? null : data?.data?.metrics || null,
    monthlyData: customRangeInvalid ? [] : data?.data?.monthly || [],
    isPending: isPending && !customRangeInvalid,
    isError: isError || customRangeInvalid,
    error: errorMessage,
    timeRange,
    customStart,
    customEnd,
    refetch,
  };
}
