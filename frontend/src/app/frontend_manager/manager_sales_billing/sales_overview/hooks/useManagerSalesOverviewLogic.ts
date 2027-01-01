// DATA FLOW: URL/local UI state + scoped session identity → endpoint-exact TanStack Query params + Zustand UI store → observable UI result.
'use client';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerSalesOverviewQueryKeys } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.query_keys';
import { MANAGER_SALES_OVERVIEW_ROUTES } from '@/app/frontend_manager/manager_sales_billing/sales_overview/config/manager_sales_overview.url_config';
import { MANAGER_SALES_OVERVIEW_CUSTOM_DATE_RANGE, MANAGER_SALES_OVERVIEW_DEFAULT_DATE_RANGE, MANAGER_SALES_OVERVIEW_FIRST_PAGE, MANAGER_SALES_OVERVIEW_PAGE_SIZE } from '@/app/frontend_manager/manager_sales_billing/sales_overview/constants/manager_sales_overview_date_filter.constants';
import { useSalesOverviewQuery, useMembershipReportQuery, usePendingPaymentsQuery, useAllMembershipsQuery } from '@/app/frontend_manager/manager_sales_billing/sales_overview/hooks/useManagerSalesOverviewQueries';
import { useManagerSalesOverviewUiStore } from '@/app/frontend_manager/manager_sales_billing/sales_overview/state/useManagerSalesOverviewUiStore';
import type { ManagerSalesOverviewMembershipFilter, ManagerSalesOverviewViewModel, SalesInitialData } from '@/app/frontend_manager/manager_sales_billing/sales_overview/types/manager_sales_overview.types';
import { getManagerSalesOverviewMembershipFilterId, ManagerSalesOverviewBuildMembershipFilterSearchParams } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewBuildMembershipFilterSearchParams';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewLocalGetErrorMessage';
import { resolveManagerSalesOverviewMembershipFilter } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewResolveMembershipFilter';
import { ManagerSalesOverviewResolveView } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewResolveView';

/** @description Coordinates sales_overview URL state, endpoint-exact DTO params, pagination, scoped reload, and safe errors. */
export function useManagerSalesOverviewLogic(initialData?: SalesInitialData | null): ManagerSalesOverviewViewModel {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const branchId = null;
  const userId = user?.id ?? null;

  const { search, setSearch: setUiSearch, toast, showToast } = useManagerSalesOverviewUiStore();
  const view = ManagerSalesOverviewResolveView(
    searchParams.get(MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.VIEW),
    searchParams.get(MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.LEGACY_TAB),
  );
  const membershipFilter = resolveManagerSalesOverviewMembershipFilter(searchParams.get(MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.MEMBERSHIP_FILTER));
  const setMembershipFilter = useCallback((filter: ManagerSalesOverviewMembershipFilter) => {
    const query = ManagerSalesOverviewBuildMembershipFilterSearchParams(searchParams.toString(), filter);
    router.replace(`${pathname}?${query}`, { scroll: false });
  }, [pathname, router, searchParams]);
  const customStartDate = searchParams.get(MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.START_DATE) || '';
  const customEndDate = searchParams.get(MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.END_DATE) || '';
  const currentPage = Math.max(MANAGER_SALES_OVERVIEW_FIRST_PAGE, Number(searchParams.get(MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.PAGE)) || MANAGER_SALES_OVERVIEW_FIRST_PAGE);
  const currentRange = searchParams.get(MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.RANGE) || MANAGER_SALES_OVERVIEW_DEFAULT_DATE_RANGE;

  const updateUrl = useCallback((updates: Record<string, string | null>, resetPage = true) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    if (resetPage && !Object.hasOwn(updates, MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.PAGE)) {
      params.set(MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.PAGE, String(MANAGER_SALES_OVERVIEW_FIRST_PAGE));
    }
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const setSearch = useCallback((value: string) => {
    setUiSearch(value);
    updateUrl({ [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.SEARCH]: value || null }, true);
  }, [setUiSearch, updateUrl]);
  const setView = useCallback((value: ManagerSalesOverviewViewModel['view']) =>
    updateUrl({ [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.VIEW]: value, [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.LEGACY_TAB]: null }, false), [updateUrl]);
  const setCustomStartDate = useCallback((value: string) =>
    updateUrl({ [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.START_DATE]: value || null, [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.RANGE]: MANAGER_SALES_OVERVIEW_CUSTOM_DATE_RANGE }), [updateUrl]);
  const setCustomEndDate = useCallback((value: string) =>
    updateUrl({ [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.END_DATE]: value || null, [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.RANGE]: MANAGER_SALES_OVERVIEW_CUSTOM_DATE_RANGE }), [updateUrl]);
  const setCurrentPage = useCallback((value: number) =>
    updateUrl({ [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.PAGE]: String(Math.max(MANAGER_SALES_OVERVIEW_FIRST_PAGE, value)) }, false), [updateUrl]);

  const dateRangeParams = useMemo(() => {
    const params: Record<string, string> = { [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.RANGE]: currentRange };
    if (currentRange === MANAGER_SALES_OVERVIEW_CUSTOM_DATE_RANGE) {
      if (customStartDate) params[MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.START_DATE] = customStartDate;
      if (customEndDate) params[MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.END_DATE] = customEndDate;
    }
    return params;
  }, [currentRange, customStartDate, customEndDate]);

  const pendingParams = useMemo(() => {
    const params: Record<string, string> = {
      [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.PAGE]: String(currentPage),
      [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.LIMIT]: String(MANAGER_SALES_OVERVIEW_PAGE_SIZE),
    };
    if (search.trim()) params[MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.SEARCH] = search.trim();
    return params;
  }, [currentPage, search]);

  const reportParams = useMemo(() => ({ ...dateRangeParams, ...pendingParams }), [dateRangeParams, pendingParams]);
  const allMembershipsParams = useMemo(() => {
    const params: Record<string, string> = { ...reportParams };
    if (membershipFilter !== 'All') {
      params[MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.MEMBERSHIP_FILTER] = getManagerSalesOverviewMembershipFilterId(membershipFilter);
    }
    return params;
  }, [membershipFilter, reportParams]);

  const overview = useSalesOverviewQuery(dateRangeParams);
  const report = useMembershipReportQuery(reportParams);
  const pending = usePendingPaymentsQuery(pendingParams);
  const all = useAllMembershipsQuery(allMembershipsParams);
  const salesQueryError = [overview.error, report.error, pending.error, all.error].find(Boolean);
  const errorMessage = salesQueryError ? ManagerInfrastructureGetErrorMessage(salesQueryError, t('TEXT_GENERIC_ERROR')) : '';

  const loadAll = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ManagerSalesOverviewQueryKeys.scopedAll({ tenantId, branchId, userId }) });
  }, [queryClient, tenantId, branchId, userId]);

  const hasActiveFilters = Boolean(search.trim() || membershipFilter !== 'All' || currentRange !== MANAGER_SALES_OVERVIEW_DEFAULT_DATE_RANGE);
  const clearFilters = useCallback(() => {
    setUiSearch('');
    updateUrl({
      [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.SEARCH]: null,
      [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.MEMBERSHIP_FILTER]: null,
      [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.RANGE]: null,
      [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.START_DATE]: null,
      [MANAGER_SALES_OVERVIEW_ROUTES.QUERY_PARAMS.END_DATE]: null,
    }, true);
  }, [setUiSearch, updateUrl]);

  const pendingPayments = pending.data?.members ?? initialData?.pendingPayments ?? [];
  return {
    view, setView, membershipFilter, setMembershipFilter, search, setSearch, customStartDate, setCustomStartDate, customEndDate, setCustomEndDate, currentPage, setCurrentPage,
    overviewData: overview.data ?? initialData?.overviewData ?? [], membershipReport: report.data?.report ?? initialData?.membershipReport ?? [],
    membershipReportTotal: report.data?.total ?? report.data?.report?.length ?? initialData?.membershipReport?.length ?? 0,
    membershipTotals: report.data?.totals ?? initialData?.membershipTotals ?? { activeCount: 0, revenue: 0, totalReceivable: 0, totalReceived: 0, remaining: 0, refunds: 0 },
    pendingPayments, pendingTotal: pending.data?.total ?? initialData?.pendingTotal ?? 0,
    pendingTotalCount: pending.data?.totalCount ?? initialData?.pendingTotalCount ?? pendingPayments.length,
    allMemberships: all.data?.members ?? initialData?.allMemberships ?? [], allMembershipsTotal: all.data?.total ?? initialData?.allMembershipsTotal ?? 0,
    isPending: overview.isPending || report.isPending || pending.isPending || all.isPending, isError: overview.isError || report.isError || pending.isError || all.isError, errorMessage,
    loadAll, hasActiveFilters, clearFilters, toast, showToast,
  };
}
