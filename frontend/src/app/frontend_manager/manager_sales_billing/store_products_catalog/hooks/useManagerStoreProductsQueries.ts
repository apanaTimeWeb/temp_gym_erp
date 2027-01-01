// DATA FLOW: Catalog filters + scoped session identity → product & summary queries → catalog grid and KPI cards.
'use client';
import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/api/manager_sales_billing_store_products_catalog.api';
import {
  isSameStoreCatalogScope,
  ManagerStoreProductsQueryKeys,
} from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/api/manager_sales_billing_store_products_catalog.query_keys';
import type {
  ManagerStoreProductsSortOrder,
  Product,
  StoreInitialData,
  StoreSummary,
} from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/manager_sales_billing_store_products_catalog.types';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_sales_billing/store_products_catalog/utils/ManagerStoreProductsCatalogLocalDomainError';

const STORE_CATALOG_STALE_TIME_MS = 60_000;
const STORE_CATALOG_GC_TIME_MS = 300_000;

/**
 * @description Loads the catalog product page and store summary as tenant/branch/user-scoped queries.
 * @edge-case placeholderData is preserved only within the active tenant/branch/user scope so switching sessions never leaks stale products.
 */
export function useManagerStoreProductsQueries(
  currentPage: number,
  sortOrder: ManagerStoreProductsSortOrder,
  debouncedSearch: string,
  startDate: string,
  endDate: string,
  categoryFilter: string,
  stockFilter: string,
  _showToast: (msg: string, type: import('@/app/frontend_manager/manager_sales_billing/store_products_catalog/types/ManagerStoreProductsCatalogLocalToastTypes').ManagerToastType) => void,
  initialData?: StoreInitialData | null,
) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
  const params = useMemo(() => {
    const next: Record<string, string> = {
      page: String(currentPage),
      limit: '12',
      category: categoryFilter,
      stock: stockFilter,
      sortOrder,
    };
    if (debouncedSearch.trim()) next.search = debouncedSearch.trim();
    return next;
  }, [currentPage, debouncedSearch, categoryFilter, stockFilter, sortOrder]);
  const productKey = useMemo(() => ManagerStoreProductsQueryKeys.products(params, scope), [params, scope]);
  const summaryKey = useMemo(() => ManagerStoreProductsQueryKeys.summary(scope), [scope]);

  const productsQuery = useQuery({
    queryKey: productKey,
    queryFn: async () => {
      const response = await ManagerStoreProductsApi.fetchProducts(params);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response.data ?? { products: [], total: 0 };
    },
    initialData: initialData ? { products: initialData.products, total: initialData.products.length } : undefined,
    staleTime: STORE_CATALOG_STALE_TIME_MS,
    gcTime: STORE_CATALOG_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameStoreCatalogScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });

  const summaryQuery = useQuery({
    queryKey: summaryKey,
    queryFn: async () => {
      const response = await ManagerStoreProductsApi.fetchStoreSummary();
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response.data ?? null;
    },
    initialData: initialData?.summary ?? undefined,
    staleTime: STORE_CATALOG_STALE_TIME_MS,
    gcTime: STORE_CATALOG_GC_TIME_MS,
  });

  const setProducts = useCallback(
    (updater: Product[] | ((previous: Product[]) => Product[])) =>
      queryClient.setQueryData<{ products: Product[]; total: number }>(productKey, (previous) => {
        const current = previous?.products ?? [];
        const products = typeof updater === 'function' ? updater(current) : updater;
        return { products, total: products.length };
      }),
    [productKey, queryClient],
  );
  const setSummary = useCallback(
    (updater: StoreSummary | null | ((previous: StoreSummary | null) => StoreSummary | null)) =>
      queryClient.setQueryData<StoreSummary | null>(summaryKey, (previous) =>
        typeof updater === 'function' ? updater(previous ?? null) : updater,
      ),
    [summaryKey, queryClient],
  );
  const loadAll = useCallback(async () => {
    await Promise.all([productsQuery.refetch(), summaryQuery.refetch()]);
  }, [productsQuery, summaryQuery]);

  return {
    products: productsQuery.data?.products ?? [],
    totalCount: productsQuery.data?.total ?? (productsQuery.data?.products?.length ?? 0),
    setProducts,
    summary: summaryQuery.data ?? null,
    setSummary,
    isPending: productsQuery.isPending || summaryQuery.isPending,
    isFetching: productsQuery.isFetching || summaryQuery.isFetching,
    isError: productsQuery.isError || summaryQuery.isError,
    error: productsQuery.error ?? summaryQuery.error,
    loadAll,
  };
}
