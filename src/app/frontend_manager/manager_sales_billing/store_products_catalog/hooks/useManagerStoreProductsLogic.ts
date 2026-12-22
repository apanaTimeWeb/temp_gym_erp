// DATA FLOW: URL/local UI state → debounced search → scoped catalog queries & product mutations → UI view model.
'use client';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import { useTranslations } from 'next-intl';

import { MANAGER_STORE_PRODUCTS_LEGACY_TAB_QUERY_PARAM, MANAGER_STORE_PRODUCTS_VIEW_QUERY_PARAM } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/constants/manager_store_products_view.constants';
import { useManagerStoreProducts } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProducts';
import { useManagerInfrastructureDebounce } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsCatalogLocalDebounce';
import { useManagerStoreProductsQueries } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/hooks/useManagerStoreProductsQueries';
import { useManagerStoreProductsUiStore } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/state/useManagerStoreProductsUiStore';
import type { ManagerStoreProductsSortOrder, StoreInitialData } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/manager_sales_billing_store_products_catalog.types';
import { ManagerStoreProductsBuildViewSearchParams } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsBuildViewSearchParams';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalGetErrorMessage';
import { resolveManagerStoreProductsView } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsResolveView';

function resolveSortOrder(value: string | null): ManagerStoreProductsSortOrder {
  return value === 'ASC' ? 'ASC' : 'DESC';
}

/**
 * @description Coordinates store catalog URL filters, debounced search, queries, mutations, and safe error messaging.
 * @edge-case Invalid page/sortOrder values normalize to page 1 and DESC; changing non-page filters resets pagination.
 */
export function useManagerStoreProductsLogic(initialData?: StoreInitialData | null) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const view = resolveManagerStoreProductsView(
    searchParams.get(MANAGER_STORE_PRODUCTS_VIEW_QUERY_PARAM),
    searchParams.get(MANAGER_STORE_PRODUCTS_LEGACY_TAB_QUERY_PARAM),
  );

  const search = searchParams.get('search') || '';
  const categoryFilter = searchParams.get('categoryFilter') || 'ALL';
  const stockFilter = searchParams.get('stockFilter') || 'ALL';
  const currentPage = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const startDate = searchParams.get('startDate') || '';
  const endDate = searchParams.get('endDate') || '';
  const sortOrder = resolveSortOrder(searchParams.get('sortOrder'));
  const debouncedSearch = useManagerInfrastructureDebounce(search, 300);

  const setUrlParam = useCallback((key: string, value: string | null) => {
    const current = new URLSearchParams(searchParams.toString());
    if (value) current.set(key, value);
    else current.delete(key);
    if (key === MANAGER_STORE_PRODUCTS_VIEW_QUERY_PARAM) current.delete(MANAGER_STORE_PRODUCTS_LEGACY_TAB_QUERY_PARAM);
    if (key !== 'page' && key !== 'tab' && key !== MANAGER_STORE_PRODUCTS_VIEW_QUERY_PARAM) current.set('page', '1');
    router.replace(`${pathname}?${current.toString()}`, { scroll: false });
  }, [searchParams, pathname, router]);

  const setTab = useCallback((nextView: typeof view) => {
    const query = ManagerStoreProductsBuildViewSearchParams(searchParams.toString(), nextView);
    router.replace(`${pathname}?${query}`, { scroll: false });
  }, [pathname, router, searchParams]);
  const setSearch = useCallback((val: string) => setUrlParam('search', val || null), [setUrlParam]);
  const hasActiveFilters = Boolean(search.trim() || categoryFilter !== 'ALL' || stockFilter !== 'ALL' || startDate || endDate || sortOrder !== 'DESC');
  const clearFilters = useCallback(() => {
    const current = new URLSearchParams(searchParams.toString());
    ['search', 'categoryFilter', 'stockFilter', 'startDate', 'endDate', 'sortOrder'].forEach((k) => current.delete(k));
    current.set('page', '1');
    router.replace(`${pathname}?${current.toString()}`, { scroll: false });
  }, [pathname, router, searchParams]);
  const setCategoryFilter = useCallback((val: string) => setUrlParam('categoryFilter', val || null), [setUrlParam]);
  const setStockFilter = useCallback((val: string) => setUrlParam('stockFilter', val || null), [setUrlParam]);
  const setCurrentPage = useCallback((val: number) => setUrlParam('page', val.toString()), [setUrlParam]);
  const setStartDate = useCallback((val: string) => setUrlParam('startDate', val || null), [setUrlParam]);
  const setEndDate = useCallback((val: string) => setUrlParam('endDate', val || null), [setUrlParam]);
  const setSortOrder = useCallback((val: ManagerStoreProductsSortOrder) => setUrlParam('sortOrder', val), [setUrlParam]);

  const ui = useManagerStoreProductsUiStore();
  const { showToast, hideToast } = ui;

  const { products, totalCount, setProducts, summary, setSummary, isPending, isFetching, isError, error, loadAll } =
    useManagerStoreProductsQueries(currentPage, sortOrder, debouncedSearch, startDate, endDate, categoryFilter, stockFilter, showToast, initialData);

  const productLogic = useManagerStoreProducts(setProducts, setSummary, showToast);

  return {
    view, setTab,
    products, totalCount, summary, isPending, isFetching, isError,
    errorMessage: error ? ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR')) : '',
    saving: productLogic.isSaving,
    toast: ui.toast, printData: ui.printData, setPrintData: ui.setPrintData,
    search, debouncedSearch, setSearch,
    categoryFilter, setCategoryFilter, stockFilter, setStockFilter,
    currentPage, setCurrentPage,
    startDate, setStartDate, endDate, setEndDate, sortOrder, setSortOrder,
    hasActiveFilters, clearFilters,
    ...productLogic,
    hideToast, loadAll,
  };
}
