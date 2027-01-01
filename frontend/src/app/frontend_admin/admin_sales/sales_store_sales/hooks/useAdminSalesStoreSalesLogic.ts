"use client";
// RESPONSIBILITY: Coordinates URL filters and order/summary queries for Store Sales only.
import { normalizeAdminSalesStoreSalesUrlPage } from '@/app/frontend_admin/admin_sales/sales_store_sales/utils/AdminSalesStoreSalesUrlPage';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect } from 'react';
import { usePathname,useRouter,useSearchParams } from 'next/navigation';
import {
  ADMIN_SALES_STORE_SALES_ITEMS_PER_PAGE,
  DATE_FILTERS,
} from '@/app/frontend_admin/admin_sales/sales_store_sales/constants/AdminSalesStoreSalesConstants';
import { useAdminSalesDebounce } from '@/app/frontend_admin/admin_sales/sales_store_sales/hooks/useAdminSalesStoreSalesDebounce';
import { useAdminSalesStoreSalesEntityQueries } from '@/app/frontend_admin/admin_sales/sales_store_sales/hooks/useAdminSalesStoreSalesEntityQueries';
import { isValidAdminSalesStoreSalesDateRange } from '@/app/frontend_admin/admin_sales/sales_store_sales/utils/AdminSalesStoreSalesDateRangeUtils';
import type { AdminSalesStoreSalesState } from '@/app/frontend_admin/admin_sales/sales_store_sales/types/AdminSalesStoreSalesTypes';

export function useAdminSalesLogic(): AdminSalesStoreSalesState {
  const t = useTranslations();
  const router = useRouter();
  const params = useSearchParams();
  const pathname = usePathname();
  const selectedBranchId = params.get('branchId') || 'all';
  const rawRange = params.get('range') || 'this_month';
  const range = (DATE_FILTERS as readonly string[]).includes(rawRange) ? rawRange : 'this_month';
  const startDate = params.get('startDate') ?? '';
  const endDate = params.get('endDate') ?? '';
  const isCustomRangeBlocked = range === 'custom' && !isValidAdminSalesStoreSalesDateRange(startDate, endDate);
  const dateParams: Record<string, string> = range === 'custom' && !isCustomRangeBlocked ? { startDate, endDate } : {};
  const search = params.get('search') || '';
  const debouncedSearch = useAdminSalesDebounce(search, 300);
  const currentPage = normalizeAdminSalesStoreSalesUrlPage(params.get('page'));
  const updateQuery = useCallback((updates: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(updates).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
    const query = next.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [params, pathname, router]);
  const setSearch = useCallback((value: string) => updateQuery({ search: value || null, page: '1' }), [updateQuery]);
  const setCurrentPage = useCallback((page: number) => updateQuery({ page: String(normalizeAdminSalesStoreSalesUrlPage(page)) }), [updateQuery]);
  const queryParams: Record<string, string> = {
    limit: String(ADMIN_SALES_STORE_SALES_ITEMS_PER_PAGE),
    page: String(currentPage),
    range,
    ...(selectedBranchId !== 'all' ? { branchId: selectedBranchId } : {}),
    ...(debouncedSearch ? { search: debouncedSearch } : {}),
    ...dateParams,
  };
  const summaryParams: Record<string, string> = {
    range,
    ...(selectedBranchId !== 'all' ? { branchId: selectedBranchId } : {}),
    ...dateParams,
  };
  const queries = useAdminSalesStoreSalesEntityQueries({ queryParams, summaryParams, enabled: !isCustomRangeBlocked });
  const confirmedTotal = queries.orders.status === 'success' ? queries.orders.data?.data?.total : undefined;
  const lastPage =
    typeof confirmedTotal === 'number' && Number.isSafeInteger(confirmedTotal) && confirmedTotal >= 0
      ? Math.max(1, Math.ceil(confirmedTotal / ADMIN_SALES_STORE_SALES_ITEMS_PER_PAGE))
      : null;

  useEffect(() => {
    if (lastPage !== null && currentPage > lastPage) updateQuery({ page: String(lastPage) });
  }, [lastPage, currentPage, updateQuery]);

  return {
    isCustomRangeBlocked,
    startDate,
    endDate,
    search,
    setSearch,
    currentPage,
    setCurrentPage,
    storeOrders: queries.orders.data?.data?.orders ?? [],
    storeOrdersTotal: queries.orders.data?.data?.total ?? 0,
    storeStatus: queries.orders.status,
    storeError: queries.orders.error ? t('sales.AdminRepair.requestFailed') : '',
    retryStoreOrders: queries.orders.refetch,
    storeSummary: queries.summary.data?.data?.summary ?? null,
    storeSummaryStatus: queries.summary.status,
    storeSummaryError: queries.summary.error ? t('sales.AdminRepair.requestFailed') : '',
    retryStoreSummary: queries.summary.refetch,
  };
}
