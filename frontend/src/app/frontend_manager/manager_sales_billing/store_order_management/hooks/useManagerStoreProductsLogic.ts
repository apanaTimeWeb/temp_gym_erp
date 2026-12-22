// DATA FLOW: URL-backed order filters → debounced search → scoped orders API query → receipt UI state.
'use client';
import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { useManagerStoreOrderManagementDebounce } from '@/app/frontend_manager/manager_sales_billing/store_order_management/hooks/useManagerStoreOrderManagementDebounce';
import { useManagerStoreProductsQueries } from '@/app/frontend_manager/manager_sales_billing/store_order_management/hooks/useManagerStoreProductsQueries';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_order_management/state/useManagerStoreProductsUiStore';
import type {
  ManagerStoreProductsSortOrder,
  StoreInitialData,
} from '@/app/frontend_manager/manager_sales_billing/store_order_management/types/manager_sales_billing_store_order_management.types';
import { getManagerStoreOrderManagementErrorMessage } from '@/app/frontend_manager/manager_sales_billing/store_order_management/utils/ManagerStoreOrderManagementErrorMessage';

function resolveSortOrder(value: string | null): ManagerStoreProductsSortOrder {
  return value === 'ASC' ? 'ASC' : 'DESC';
}

/**
 * @description Coordinates shareable order-list filters, debounced search, scoped order queries, and receipt/print UI state.
 * @dependencies Uses Next.js URL navigation, module-local debounce, UI store, orders query hook, and safe error-message helper.
 * @edge-case Invalid page/sortOrder values safely normalize to page 1 and DESC; changing non-page filters resets pagination.
 */
export function useManagerStoreProductsLogic(initialData?: StoreInitialData | null) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.get('search') || '';
  const currentPage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const sortOrder = resolveSortOrder(searchParams.get('sortOrder'));
  const debouncedSearch = useManagerStoreOrderManagementDebounce(search, 300);

  const setUrlParam = useCallback(
    (key: string, value: string | null) => {
      const current = new URLSearchParams(searchParams.toString());
      if (value) current.set(key, value);
      else current.delete(key);
      if (key !== 'page') current.set('page', '1');
      router.replace(`${pathname}${current.toString() ? `?${current.toString()}` : ''}`, { scroll: false });
    },
    [searchParams, pathname, router],
  );

  const setSearch = useCallback((value: string) => setUrlParam('search', value || null), [setUrlParam]);
  const setCurrentPage = useCallback((value: number) => setUrlParam('page', String(Math.max(1, value))), [setUrlParam]);
  const setStartDate = useCallback((value: string) => setUrlParam('startDate', value || null), [setUrlParam]);
  const setEndDate = useCallback((value: string) => setUrlParam('endDate', value || null), [setUrlParam]);
  const setSortOrder = useCallback((value: ManagerStoreProductsSortOrder) => setUrlParam('sortOrder', value), [setUrlParam]);
  const hasActiveFilters = Boolean(search.trim() || startDate || endDate || sortOrder !== 'DESC');

  const clearFilters = useCallback(() => {
    const current = new URLSearchParams(searchParams.toString());
    ['search', 'startDate', 'endDate', 'sortOrder', 'page'].forEach((k) => current.delete(k));
    router.replace(`${pathname}${current.toString() ? `?${current.toString()}` : ''}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const ui = useManagerStoreProductsUiStore();
  const query = useManagerStoreProductsQueries(
    currentPage,
    sortOrder,
    debouncedSearch,
    startDate,
    endDate,
    'ALL',
    'ALL',
    ui.showToast,
    initialData,
  );
  return {
    ...query,
    errorMessage: query.error ? getManagerStoreOrderManagementErrorMessage(query.error, t('TEXT_GENERIC_ERROR')) : '',
    currentPage,
    setCurrentPage,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    sortOrder,
    setSortOrder,
    search,
    setSearch,
    debouncedSearch,
    hasActiveFilters,
    clearFilters,
    setPrintData: ui.setPrintData,
    printData: ui.printData,
    toast: ui.toast,
    hideToast: ui.hideToast,
    loadAll: query.loadAll,
  };
}
