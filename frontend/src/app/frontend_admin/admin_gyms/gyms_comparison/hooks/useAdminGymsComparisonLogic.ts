"use client";
// RESPONSIBILITY: Coordinates live branch comparison queries, URL filter params, chip selection, and CSV/print actions.
// DATA FLOW: URL search params & live API query -> useAdminGymsComparisonLogic -> UI components.

import { useCallback, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { AdminGymsComparisonApi } from '@/app/frontend_admin/admin_gyms/gyms_comparison/api/admin_gyms_comparison.api';
import { ADMIN_GYMS_COMPARISON_QUERY_KEYS, isSameGymsComparisonTenantScope } from '@/app/frontend_admin/admin_gyms/gyms_comparison/constants/AdminGymsComparisonQueryKeys';
import { COMPARISON_METRIC_FILTER, COMPARISON_MIN_SELECTED_BRANCHES, DEFAULT_COMPARISON_CURRENCY_CODE } from '@/app/frontend_admin/admin_gyms/gyms_comparison/constants/AdminGymsComparisonConstants';
import { computeBranchComparisonHighlights, exportComparisonBranchesCsv, formatComparisonCurrency } from '@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonFormatCurrency';
import type { ComparisonBranch, ComparisonMetricFilter } from '@/app/frontend_admin/admin_gyms/gyms_comparison/types/AdminGymsComparisonTypes';

function parseMetricFilter(raw: string | null): ComparisonMetricFilter {
  if (raw === COMPARISON_METRIC_FILTER.FINANCIAL || raw === COMPARISON_METRIC_FILTER.OPERATIONS) return raw;
  return COMPARISON_METRIC_FILTER.ALL;
}

export function useAdminGymsComparisonLogic() {
  const { user } = usePermissions();
  const locale = useLocale();
  const t = useTranslations();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const branchSearch = searchParams.get('search') ?? '';
  const metricFilter = parseMetricFilter(searchParams.get('metric'));
  const selectedBranchIdParam = searchParams.get('branchId') || 'all';
  const [customSelectedIds, setCustomSelectedIds] = useState<string[] | null>(null);

  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: selectedBranchIdParam, role: user?.role, userId: user?.id }),
    [user?.tenantId, selectedBranchIdParam, user?.role, user?.id],
  );

  const comparisonQuery = useQuery({
    queryKey: ADMIN_GYMS_COMPARISON_QUERY_KEYS.scopedKey(tenantScope, 'list'),
    queryFn: () => AdminGymsComparisonApi.fetchComparisonBranches(),
    staleTime: 5 * 60 * 1000,
    placeholderData: (previousData, previousQuery) =>
      isSameGymsComparisonTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
  });

  const allBranches: ComparisonBranch[] = useMemo(
    () => (Array.isArray(comparisonQuery.data?.data) ? comparisonQuery.data.data : []),
    [comparisonQuery.data],
  );

  const effectiveSelectedIds = useMemo(() => {
    const validIds = new Set(allBranches.map((branch) => branch.id));
    if (customSelectedIds === null) return allBranches.map((branch) => branch.id);
    const filtered = customSelectedIds.filter((id) => validIds.has(id));
    return filtered.length > 0 ? filtered : allBranches.map((branch) => branch.id);
  }, [allBranches, customSelectedIds]);

  const filteredBranchesList = useMemo(() => {
    const query = branchSearch.trim().toLowerCase();
    if (!query) return allBranches;
    return allBranches.filter((b) => b.name.toLowerCase().includes(query) || b.location.toLowerCase().includes(query));
  }, [allBranches, branchSearch]);

  const branches = useMemo(
    () => allBranches.filter((branch) => effectiveSelectedIds.includes(branch.id)),
    [allBranches, effectiveSelectedIds],
  );

  const highlights = useMemo(() => computeBranchComparisonHighlights(allBranches), [allBranches]);
  const maxRevenue = useMemo(() => Math.max(1, ...allBranches.map((b) => b.revenue)), [allBranches]);
  const maxMembers = useMemo(() => Math.max(1, ...allBranches.map((b) => b.studentsCount)), [allBranches]);

  const setUrlParam = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(searchParams.toString());
      if (value && value !== COMPARISON_METRIC_FILTER.ALL) next.set(key, value);
      else next.delete(key);
      const query = next.toString();
      router.replace(`${pathname}${query ? `?${query}` : ''}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const setBranchSearch = useCallback((value: string) => setUrlParam('search', value || null), [setUrlParam]);
  const setMetricFilter = useCallback((value: ComparisonMetricFilter) => setUrlParam('metric', value), [setUrlParam]);

  const toggleBranch = useCallback(
    (id: string) => {
      if (effectiveSelectedIds.includes(id)) {
        if (effectiveSelectedIds.length > COMPARISON_MIN_SELECTED_BRANCHES) {
          setCustomSelectedIds(effectiveSelectedIds.filter((item) => item !== id));
        }
      } else {
        setCustomSelectedIds([...effectiveSelectedIds, id]);
      }
    },
    [effectiveSelectedIds],
  );

  const activeCurrencyCode = useMemo(() => {
    const codes = new Set(allBranches.map((b) => b.currencyCode).filter((c): c is string => Boolean(c)));
    return codes.size === 1 ? ([...codes][0] ?? DEFAULT_COMPARISON_CURRENCY_CODE) : DEFAULT_COMPARISON_CURRENCY_CODE;
  }, [allBranches]);

  const formatCurrency = useCallback(
    (value: number, currencyCode?: string) =>
      formatComparisonCurrency(value, locale, currencyCode ?? activeCurrencyCode),
    [activeCurrencyCode, locale],
  );

  const handleExportCsv = useCallback(() => {
    if (!branches.length) return;
    exportComparisonBranchesCsv(branches, {
      metric: t('admin_gyms_comparison.table_metric_col'),
      status: t('admin_gyms_comparison.row_status'),
      revenue: t('admin_gyms_comparison.row_revenue'),
      expenses: t('admin_gyms_comparison.row_expenses'),
      netProfit: t('admin_gyms_comparison.row_net_profit'),
      margin: t('admin_gyms_comparison.row_margin'),
      members: t('admin_gyms_comparison.row_active_members'),
      staff: t('admin_gyms_comparison.row_staff'),
      equipment: t('admin_gyms_comparison.row_equipment'),
      occupancy: t('admin_gyms_comparison.row_occupancy'),
    });
  }, [branches, t]);

  return {
    allBranches,
    filteredBranchesList,
    branches,
    selectedBranchIds: effectiveSelectedIds,
    metricFilter,
    setMetricFilter,
    branchSearch,
    setBranchSearch,
    toggleBranch,
    highlights,
    maxRevenue,
    maxMembers,
    formatCurrency,
    handleExportCsv,
    handlePrint: () => window.print(),
    isPending: comparisonQuery.isPending,
    isError: comparisonQuery.isError,
    error: comparisonQuery.error,
    retry: comparisonQuery.refetch,
  };
}
