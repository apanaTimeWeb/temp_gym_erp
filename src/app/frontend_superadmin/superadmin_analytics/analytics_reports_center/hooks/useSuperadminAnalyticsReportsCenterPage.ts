'use client';
// DATA FLOW: Validated URL parameters -> TanStack Query hooks -> typed query results -> Reports Main view.
// RESPONSIBILITY: Owns all Reports Center server-state queries and keeps query parameters synchronized.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';

import { superadminReportsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center.api';
import { SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center.query_keys';
import { SuperadminAnalyticsReportsCenterDomainError } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterFeedback';

function toReportQueryError(message: string | undefined, statusCode: number | undefined, fallback: string): Error {
  const resolvedMessage = message?.trim() || fallback;
  if (typeof statusCode === 'number' && statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
    return new SuperadminAnalyticsReportsCenterDomainError(resolvedMessage, statusCode);
  }
  return new Error(resolvedMessage);
}

/**
 * Coordinates server-state queries for revenue table data and cross-report KPI projections.
 */
export function useSuperadminAnalyticsReportsCenterPage(queryParams: Record<string, string>) {
  const revenueParams = Object.fromEntries(
    Object.entries(queryParams).filter(([key]) => ['preset', 'startDate', 'endDate'].includes(key)),
  );

  const revenue = useQuery({
    queryKey: SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS.revenue(revenueParams),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await superadminReportsApi.fetchRevenueData(revenueParams);
      if (!response.success) {
        throw toReportQueryError(response.message, response.statusCode, 'Failed to load revenue report');
      }
      return response;
    },
  });

  const cancellations = useQuery({
    queryKey: SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS.cancellations(queryParams),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await superadminReportsApi.fetchCancellationsData(queryParams);
      if (!response.success) {
        throw toReportQueryError(response.message, response.statusCode, 'Failed to load cancellations summary');
      }
      return response;
    },
  });

  const health = useQuery({
    queryKey: SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS.health(queryParams),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await superadminReportsApi.fetchHealthData(queryParams);
      if (!response.success) {
        throw toReportQueryError(response.message, response.statusCode, 'Failed to load health summary');
      }
      return response;
    },
  });

  return { revenue, cancellations, health };
}
