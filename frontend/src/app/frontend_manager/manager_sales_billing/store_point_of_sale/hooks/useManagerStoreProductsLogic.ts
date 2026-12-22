// DATA FLOW: POS product query + local cart → idempotent order mutation → receipt/WhatsApp confirmation.
'use client';
import { useCallback } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { MANAGER_STORE_PRODUCTS_ORDERS_VIEW, MANAGER_STORE_PRODUCTS_VIEW_QUERY_PARAM } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/constants/manager_store_products_view.constants';
import { useManagerStorePointOfSaleDebounce } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStorePointOfSaleDebounce';
import { useManagerStoreProductsOrder } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsOrder';
import { useManagerStoreProductsQueries } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/hooks/useManagerStoreProductsQueries';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/state/useManagerStoreProductsUiStore';
import type { ManagerStoreProductsSortOrder, StoreInitialData } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_sales_billing_store_point_of_sale.types';
import { getManagerStorePointOfSaleErrorMessage } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStorePointOfSaleErrorToast';

function resolveSortOrder(value: string | null): ManagerStoreProductsSortOrder {
  return value === 'ASC' ? 'ASC' : 'DESC';
}

/**
 * @description Coordinates POS URL filters, debounced product search, local receipt/toast state, and order workflow hook.
 * @edge-case Invalid page/sortOrder values normalize to page 1 and DESC; changing non-page filters resets pagination.
 */
export function useManagerStoreProductsLogic(initialData?: StoreInitialData | null) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const { confirm } = useConfirm();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.get('search') || '';
  const categoryFilter = searchParams.get('categoryFilter') || 'ALL';
  const stockFilter = searchParams.get('stockFilter') || 'ALL';
  const currentPage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const sortOrder = resolveSortOrder(searchParams.get('sortOrder'));
  const debouncedSearch = useManagerStorePointOfSaleDebounce(search, 300);

  const setUrlParam = useCallback((key: string, value: string | null) => {
    const current = new URLSearchParams(searchParams.toString());
    if (value) current.set(key, value);
    else current.delete(key);
    if (key !== 'page') current.set('page', '1');
    router.replace(`${pathname}?${current.toString()}`, { scroll: false });
  }, [searchParams, pathname, router]);

  const setSearch = useCallback((v: string) => setUrlParam('search', v || null), [setUrlParam]);
  const setCategoryFilter = useCallback((v: string) => setUrlParam('categoryFilter', v || null), [setUrlParam]);
  const setStockFilter = useCallback((v: string) => setUrlParam('stockFilter', v || null), [setUrlParam]);
  const setCurrentPage = useCallback((v: number) => setUrlParam('page', String(Math.max(1, v))), [setUrlParam]);
  const setStartDate = useCallback((v: string) => setUrlParam('startDate', v || null), [setUrlParam]);
  const setEndDate = useCallback((v: string) => setUrlParam('endDate', v || null), [setUrlParam]);
  const setSortOrder = useCallback((v: ManagerStoreProductsSortOrder) => setUrlParam('sortOrder', v), [setUrlParam]);
  const hasActiveFilters = Boolean(search.trim() || categoryFilter !== 'ALL' || stockFilter !== 'ALL' || startDate || endDate || sortOrder !== 'DESC');

  const clearFilters = useCallback(() => {
    const current = new URLSearchParams(searchParams.toString());
    ['search', 'categoryFilter', 'stockFilter', 'startDate', 'endDate', 'sortOrder', 'page'].forEach((k) => current.delete(k));
    router.replace(`${pathname}${current.toString() ? `?${current.toString()}` : ''}`, { scroll: false });
  }, [pathname, router, searchParams]);

  const ui = useManagerStoreProductsUiStore();
  const query = useManagerStoreProductsQueries(currentPage, sortOrder, debouncedSearch, startDate, endDate, categoryFilter, stockFilter, ui.showToast, initialData);
  const setTab = useCallback((view: typeof MANAGER_STORE_PRODUCTS_ORDERS_VIEW) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set(MANAGER_STORE_PRODUCTS_VIEW_QUERY_PARAM, view);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }, [searchParams, pathname, router]);
  const orderLogic = useManagerStoreProductsOrder(setTab, ui.showToast, ui.setPrintData, confirm);

  return {
    products: query.products,
    isPending: query.isPending,
    isFetching: query.isFetching,
    isError: query.isError,
    errorMessage: query.error ? getManagerStorePointOfSaleErrorMessage(query.error, t('TEXT_GENERIC_ERROR')) : '',
    saving: orderLogic.isPlacingOrder,
    toast: ui.toast,
    printData: ui.printData,
    setPrintData: ui.setPrintData,
    search,
    debouncedSearch,
    setSearch,
    categoryFilter,
    setCategoryFilter,
    stockFilter,
    setStockFilter,
    currentPage,
    setCurrentPage,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    sortOrder,
    setSortOrder,
    hasActiveFilters,
    clearFilters,
    hideToast: ui.hideToast,
    loadAll: query.loadAll,
    ...orderLogic,
  };
}
