'use client';
// DATA FLOW: URL searchParams & session scope -> TanStack Query fetchHealthReports -> filtered/sorted health rows + URL filter handlers.
// RESPONSIBILITY: Owns Tenant Health actor/tenant-scoped server state, URL parameter synchronization, and safe error classification.
import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { StatusCodes } from 'http-status-codes';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { usePermissions } from '@/lib/usePermissions';

import { superadminReportsHealthApi } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/api/superadmin_analytics_reports_health.api';
import {
  buildSuperadminAnalyticsReportsHealthScopeKey,
  SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/api/superadmin_analytics_reports_health.query_keys';
import {
  SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS,
  SUPERADMIN_REPORT_FILTER_ALL,
  SUPERADMIN_REPORT_PLAN_OPTIONS,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/constants/superadmin_analytics_reports_health.constants';
import { useSuperadminAnalyticsReportsHealthSearchDebounce } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/hooks/useSuperadminAnalyticsReportsHealthSearchDebounce';
import {
  getSuperadminAnalyticsReportsHealthPresetRange,
  isValidSuperadminAnalyticsReportsHealthDateParam,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthDateRangeUtils';
import { SuperadminAnalyticsReportsHealthDomainError } from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/utils/SuperadminAnalyticsReportsHealthFeedback';

import type {
  SuperadminAnalyticsReportsHealthDateField,
  SuperadminAnalyticsReportsHealthDatePreset,
} from '@/app/frontend_superadmin/superadmin_analytics/analytics_reports_health/types/superadmin_analytics_reports_health.types';
import type { ChangeEvent } from 'react';

/**
 * Coordinates Tenant Health URL filters, 300ms debounced search, and actor/tenant-scoped TanStack Query lifecycle.
 */
export function useSuperadminAnalyticsReportsHealthPage() {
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
  const setParam = useCallback((key: string, value: string) => setParams({ [key]: value }), [setParams]);
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  const scopeKey = useMemo(
    () => buildSuperadminAnalyticsReportsHealthScopeKey(scope),
    [scope],
  );

  const requestedPreset = getParam('preset', 'THIS_MONTH');
  const datePreset = (
    SUPERADMIN_ANALYTICS_REPORTS_DATE_PRESET_OPTIONS.some((opt) => opt.value === requestedPreset)
      ? requestedPreset
      : 'THIS_MONTH'
  ) as SuperadminAnalyticsReportsHealthDatePreset;

  const rawDateFrom = getParam('startDate', '');
  const rawDateTo = getParam('endDate', '');
  let dateFrom = isValidSuperadminAnalyticsReportsHealthDateParam(rawDateFrom) ? rawDateFrom : '';
  let dateTo = isValidSuperadminAnalyticsReportsHealthDateParam(rawDateTo) ? rawDateTo : '';
  if (dateFrom && dateTo && dateFrom > dateTo) {
    dateFrom = '';
    dateTo = '';
  }

  const presetRange =
    datePreset === 'CUSTOM'
      ? { from: '', to: '' }
      : getSuperadminAnalyticsReportsHealthPresetRange(datePreset);
  const effectiveFrom = dateFrom || presetRange.from;
  const effectiveTo = dateTo || presetRange.to;

  const committedSearch = getParam('search', '').trim().slice(0, 200);
  const { searchQuery, setSearch } = useSuperadminAnalyticsReportsHealthSearchDebounce(committedSearch, setParam);

  const requestedPlan = getParam('planFilter', SUPERADMIN_REPORT_FILTER_ALL);
  const planFilter = SUPERADMIN_REPORT_PLAN_OPTIONS.some((opt) => opt.value === requestedPlan)
    ? requestedPlan
    : SUPERADMIN_REPORT_FILTER_ALL;

  const params: Record<string, string> = { preset: datePreset };
  if (effectiveFrom) params.startDate = effectiveFrom;
  if (effectiveTo) params.endDate = effectiveTo;
  if (committedSearch) params.search = committedSearch;
  if (planFilter !== SUPERADMIN_REPORT_FILTER_ALL) params.plan = planFilter;

  const query = useQuery({
    queryKey: SUPERADMIN_ANALYTICS_REPORTS_HEALTH_QUERY_KEYS.scopedList(scope, params),
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[2] === scopeKey ? previousData : undefined,
    queryFn: async () => {
      const response = await superadminReportsHealthApi.fetchHealthReports(params);
      if (!response.success) {
        if (typeof response.statusCode === 'number' && response.statusCode < StatusCodes.INTERNAL_SERVER_ERROR) {
          throw new SuperadminAnalyticsReportsHealthDomainError(response.message, response.statusCode);
        }
        throw new Error(response.message || 'Failed to load health report');
      }
      return response.data;
    },
  });

  const handleDateChange =
    (field: SuperadminAnalyticsReportsHealthDateField) => (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      if (field === 'startDate' && effectiveTo && value > effectiveTo) return;
      if (field === 'endDate' && effectiveFrom && value < effectiveFrom) return;
      setParams({ preset: 'CUSTOM', [field]: value });
    };

  const handlePresetChange = (preset: string, from?: string, to?: string) => {
    if (preset === 'CUSTOM') {
      setParams({ preset });
      return;
    }
    setParams({ preset, startDate: from ?? '', endDate: to ?? '' });
  };

  const sortedHealthData = [...(query.data ?? [])].sort((a, b) => a.score - b.score);

  return {
    data: sortedHealthData,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    datePreset,
    dateFrom: effectiveFrom,
    dateTo: effectiveTo,
    searchQuery,
    planFilter,
    setSearch,
    setPlanFilter: (value: string) => setParam('planFilter', value),
    handleDateChange,
    handlePresetChange,
  };
}
