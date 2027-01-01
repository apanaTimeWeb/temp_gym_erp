'use client';

// DATA FLOW: URL search params, session scope & superadminReportsCancellationsApi -> useSuperadminAnalyticsReportsCancellationsPage -> Main.
// RESPONSIBILITY: Owns URL-synced filter state, actor/tenant-scoped TanStack Query v5 server state, and sanitized error messaging.

import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePermissions } from '@/lib/usePermissions';

import { superadminReportsCancellationsApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.api';
import {
  buildSuperadminAnalyticsReportsCancellationsScopeKey,
  SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/api/superadmin_analytics_reports_cancellations.query_keys';
import {
  SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS,
  SUPERADMIN_REPORT_FILTER_ALL,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/constants/superadmin_analytics_reports_cancellations.constants';
import { sanitizeSuperadminAnalyticsReportsCancellationsMessage } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_cancellations/utils/SuperadminAnalyticsReportsCancellationsFeedback';

const ALLOWED_PRESETS: ReadonlySet<string> = new Set(
  SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS.map((option) => option.value),
);

function createCancellationsApiError(message: string): Error {
  const err = new Error(message);
  err.name = 'SuperadminAnalyticsReportsCancellationsApiError';
  return err;
}

/**
 * @description Coordinates URL search/plan/date filters and scoped server-backed cancellations report queries.
 * @dependencies Uses usePermissions, atomic next/navigation URL updates, useDebouncedValue (300ms), superadminReportsCancellationsApi, and query keys.
 * @edge-case Clears search/plan/date atomically (BUG-0039), retains previous rows only within the same actor/tenant scope, and masks 5xx/SQL/stack failure messages.
 */
export function useSuperadminAnalyticsReportsCancellationsPage() {
  const t = useTranslations('superadmin_analytics_reports');
  const { user } = usePermissions();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const getParam = useCallback(
    (key: string, fallback = '') => searchParams.get(key) ?? fallback,
    [searchParams],
  );
  const setParams = useCallback(
    (updates: Record<string, string>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === '') next.delete(key);
        else next.set(key, value);
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );
  const searchQuery = getParam('search', '');
  const planFilter = getParam('planFilter', SUPERADMIN_REPORT_FILTER_ALL);
  const rawPreset = getParam('preset', 'THIS_MONTH').trim().toUpperCase();
  const preset = ALLOWED_PRESETS.has(rawPreset) ? rawPreset : 'THIS_MONTH';
  const startDate = getParam('startDate', '');
  const endDate = getParam('endDate', '');
  const debouncedSearch = useDebouncedValue(searchQuery.trim().slice(0, 200), 300);

  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  const scopeKey = useMemo(
    () => buildSuperadminAnalyticsReportsCancellationsScopeKey(scope),
    [scope],
  );

  const setSearchQuery = useCallback((value: string) => setParams({ search: value }), [setParams]);
  const setPlanFilter = useCallback((value: string) => setParams({ planFilter: value }), [setParams]);
  const clearFilters = useCallback(() => {
    setParams({
      search: '',
      planFilter: SUPERADMIN_REPORT_FILTER_ALL,
      startDate: '',
      endDate: '',
    });
  }, [setParams]);

  const queryParams = useMemo(() => {
    const params: Record<string, string> = { preset };
    if (/^\d{4}-\d{2}-\d{2}$/.test(startDate)) params.startDate = startDate;
    if (/^\d{4}-\d{2}-\d{2}$/.test(endDate)) params.endDate = endDate;
    if (debouncedSearch) params.search = debouncedSearch;
    if (planFilter && planFilter !== SUPERADMIN_REPORT_FILTER_ALL) params.plan = planFilter;
    return params;
  }, [debouncedSearch, endDate, planFilter, preset, startDate]);

  const query = useQuery({
    queryKey: SUPERADMIN_ANALYTICS_REPORTS_CANCELLATIONS_QUERY_KEYS.scopedList(scope, queryParams),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[2] === scopeKey ? previousData : undefined,
    queryFn: async () => {
      const response = await superadminReportsCancellationsApi.fetchCancellationsData(queryParams);
      if (!response.success) {
        const safeMessage = sanitizeSuperadminAnalyticsReportsCancellationsMessage(
          response.message,
          response.statusCode,
          t('ui.reports_could_not_be_loaded_56a2a15d'),
        );
        throw createCancellationsApiError(safeMessage);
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
