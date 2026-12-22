'use client';
// DATA FLOW: Validated URL parameters -> TanStack Query hooks -> typed query results -> Reports Main view.
// RESPONSIBILITY: Owns all Reports Center server-state queries and keeps query parameters synchronized.
import { useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';

import { usePermissions } from '@/lib/usePermissions';

import { superadminReportsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center.api';
import { SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/api/superadmin_analytics_reports_center.query_keys';
import {
  sanitizeSuperadminAnalyticsReportsCenterMessage,
  SuperadminAnalyticsReportsCenterDomainError,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_center/utils/SuperadminAnalyticsReportsCenterFeedback';

function toReportQueryError(message: string | undefined, statusCode: number | undefined, fallback: string): Error {
  const safeMessage = sanitizeSuperadminAnalyticsReportsCenterMessage(message, statusCode, fallback);
  if (typeof statusCode === 'number' && statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
    return new SuperadminAnalyticsReportsCenterDomainError(safeMessage, statusCode);
  }
  return new Error(safeMessage);
}

/**
 * Coordinates tenant/user-scoped server-state queries for revenue table data and cross-report KPI projections.
 */
export function useSuperadminAnalyticsReportsCenterPage(queryParams: Record<string, string>) {
  const { user } = usePermissions();
  const scope = useMemo(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const revenueParams = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(queryParams).filter(([key]) => ['preset', 'startDate', 'endDate'].includes(key)),
      ),
    [queryParams],
  );
  const revenueKey = useMemo(
    () => SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS.scopedRevenue(scope, revenueParams),
    [scope, revenueParams],
  );
  const cancellationsKey = useMemo(
    () => SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS.scopedCancellations(scope, queryParams),
    [scope, queryParams],
  );
  const healthKey = useMemo(
    () => SUPERADMIN_ANALYTICS_REPORTS_QUERY_KEYS.scopedHealth(scope, queryParams),
    [scope, queryParams],
  );

  const keepInSameScope = <TData,>(
    previousData: TData | undefined,
    previousKey: readonly unknown[] | undefined,
    nextScope: { tenantId: string; userId: string },
  ): TData | undefined => {
    const prevScope = previousKey?.[1] as { tenantId?: string; userId?: string } | undefined;
    if (!prevScope || prevScope.tenantId !== nextScope.tenantId || prevScope.userId !== nextScope.userId) {
      return undefined;
    }
    return previousData;
  };

  const revenue = useQuery({
    queryKey: revenueKey,
    placeholderData: (previousData, previousQuery) =>
      keepInSameScope(previousData, previousQuery?.queryKey, revenueKey[1]),
    queryFn: async () => {
      const response = await superadminReportsApi.fetchRevenueData(revenueParams);
      if (!response.success) {
        throw toReportQueryError(response.message, response.statusCode, 'Failed to load revenue report');
      }
      return response;
    },
  });

  const cancellations = useQuery({
    queryKey: cancellationsKey,
    placeholderData: (previousData, previousQuery) =>
      keepInSameScope(previousData, previousQuery?.queryKey, cancellationsKey[1]),
    queryFn: async () => {
      const response = await superadminReportsApi.fetchCancellationsData(queryParams);
      if (!response.success) {
        throw toReportQueryError(response.message, response.statusCode, 'Failed to load cancellations summary');
      }
      return response;
    },
  });

  const health = useQuery({
    queryKey: healthKey,
    placeholderData: (previousData, previousQuery) =>
      keepInSameScope(previousData, previousQuery?.queryKey, healthKey[1]),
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
