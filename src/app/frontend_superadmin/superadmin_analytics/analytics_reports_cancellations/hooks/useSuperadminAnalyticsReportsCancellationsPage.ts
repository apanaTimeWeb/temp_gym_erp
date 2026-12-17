'use client';

// DATA FLOW: URL search params & superadminReportsCancellationsApi -> useSuperadminAnalyticsReportsCancellationsPage -> Main.
// RESPONSIBILITY: Owns URL-synced filter state, TanStack Query v5 server state, and layered error messaging.

import { useCallback, useMemo } from 'react';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useUrlState } from '@/hooks/useUrlState';

import { superadminReportsCancellationsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.api';
import { SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.query_keys';
import { SUPERADMIN_REPORT_FILTER_ALL } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/constants/superadmin_analytics_reports_cancellations.constants';

function createCancellationsApiError(message: string): Error {
  const err = new Error(message);
  err.name = 'SuperadminAnalyticsReportsCancellationsApiError';
  return err;
}

/**
 * @description Coordinates URL search/plan/date filters and server-backed cancellations report queries.
 * @dependencies Uses useUrlState, useDebouncedValue (300ms), superadminReportsCancellationsApi, and query keys.
 * @edge-case Preserves previous data across filter changes and distinguishes API domain errors from network errors.
 */
export function useSuperadminAnalyticsReportsCancellationsPage() {
  const t = useTranslations('superadmin_analytics_reports');
  const { getParam, setParam } = useUrlState();
  const searchQuery = getParam('search', '');
  const planFilter = getParam('planFilter', SUPERADMIN_REPORT_FILTER_ALL);
  const preset = getParam('preset', 'THIS_MONTH');
  const startDate = getParam('startDate', '');
  const endDate = getParam('endDate', '');
  const debouncedSearch = useDebouncedValue(searchQuery.trim().slice(0, 200), 300);

  const setSearchQuery = useCallback((value: string) => setParam('search', value), [setParam]);
  const setPlanFilter = useCallback((value: string) => setParam('planFilter', value), [setParam]);
  const clearFilters = useCallback(() => {
    setParam('search', '');
    setParam('planFilter', SUPERADMIN_REPORT_FILTER_ALL);
    setParam('startDate', '');
    setParam('endDate', '');
  }, [setParam]);

  const queryParams = useMemo(() => {
    const params: Record<string, string> = { preset };
    if (/^\d{4}-\d{2}-\d{2}$/.test(startDate)) params.startDate = startDate;
    if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) params.endDate = endDate;
    if (debouncedSearch) params.search = debouncedSearch;
    if (planFilter && planFilter !== SUPERADMIN_REPORT_FILTER_ALL) params.plan = planFilter;
    return params;
  }, [debouncedSearch, endDate, planFilter, preset, startDate]);

  const query = useQuery({
    queryKey: SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.list(queryParams),
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await superadminReportsCancellationsApi.fetchCancellationsData(queryParams);
      if (!response.success) {
        throw createCancellationsApiError(response.message || t('ui.reports_could_not_be_loaded_56a2a15d'));
      }
      return response.data;
    },
  });

  let errorMessage: string | null = null;
  if (query.isError) {
    if (
      query.error instanceof Error &&
      query.error.name === 'SuperadminAnalyticsReportsCancellationsApiError'
    ) {
      errorMessage = query.error.message;
    } else {
      errorMessage =
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? t('errors.network')
          : t('errors.unexpected');
    }
  }

  return {
    data: query.data ?? [],
    isPending: query.isPending,
    isError: query.isError,
    errorMessage,
    refetch: query.refetch,
    searchQuery,
    setSearchQuery,
    planFilter,
    setPlanFilter,
    isFiltered: Boolean(searchQuery.trim() || planFilter !== SUPERADMIN_REPORT_FILTER_ALL || startDate || endDate),
    clearFilters,
  };
}
