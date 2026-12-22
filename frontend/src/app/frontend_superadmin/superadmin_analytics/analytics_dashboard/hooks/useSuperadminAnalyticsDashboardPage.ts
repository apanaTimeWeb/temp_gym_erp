'use client';

// DATA FLOW: URL search params & analyticsApi.fetchRevenueMetrics() → useSuperadminAnalyticsDashboardPage → SuperadminAnalyticsDashboardMain.
// RESPONSIBILITY: Fetches revenue metrics and monthly chart data with layered backend/network error handling.

import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import { usePermissions } from '@/lib/usePermissions';

import { analyticsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard.api';
import { SUPERADMIN_ANALYTICS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_dashboard/api/superadmin_analytics_dashboard.query_keys';
import {
  hasValidAnalyticsCustomRange,
  isSuperadminAnalyticsDateRange,
  sanitizeSuperadminAnalyticsMessage,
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
 * @description Executes tenant/user-scoped analytics revenue queries and masks 5xx/internal error messages.
 * @dependencies Uses usePermissions, analyticsApi.fetchRevenueMetrics, SUPERADMIN_ANALYTICS_QUERY_KEYS, and date validators.
 * @edge-case Halts query execution when custom date range is invalid or inverted and avoids mock data fallbacks.
 */
export function useSuperadminAnalyticsDashboardPage(): SuperadminAnalyticsPageReturn {
  const t = useTranslations('superadmin_analytics');
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const searchParams = useSearchParams();
  const rangeParam = searchParams.get('range');
  const timeRange: SuperadminAnalyticsTimeRange = isSuperadminAnalyticsDateRange(rangeParam)
    ? rangeParam
    : 'this_month';
  const customStart = searchParams.get('startDate') || '';
  const customEnd = searchParams.get('endDate') || '';
  const customRangeInvalid = timeRange === 'custom' && !hasValidAnalyticsCustomRange(customStart, customEnd);
  const queryKey = useMemo(
    () => SUPERADMIN_ANALYTICS_QUERY_KEYS.scopedByRange(scope, timeRange, customStart, customEnd),
    [scope, timeRange, customStart, customEnd],
  );

  const { data, error: queryError, isPending, isError, refetch } = useQuery({
    queryKey,
    enabled: !customRangeInvalid,
    queryFn: async () => {
      const response = await analyticsApi.fetchRevenueMetrics(
        timeRange === 'custom' ? { timeRange, customStart, customEnd } : { timeRange },
      );
      if (!response.success) {
        const safeMessage = sanitizeSuperadminAnalyticsMessage(
          response.message,
          response.statusCode,
          t('ui.action_failed_retry'),
        );
        throw createDashboardApiError(safeMessage);
      }
      return response;
    },
  });

  let errorMessage: string | null = null;
  if (customRangeInvalid) {
    errorMessage = t('ui.analytics_custom_range_invalid');
  } else if (isError) {
    if (queryError instanceof Error && queryError.name === 'SuperadminAnalyticsDashboardApiError') {
      errorMessage = sanitizeSuperadminAnalyticsMessage(
        queryError.message,
        undefined,
        t('ui.action_failed_retry'),
      );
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
