// DATA FLOW: POS product selector + scoped session identity → leaf-owned product query.
'use client';
import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.api';
import {
  isSameStorePosScope,
  ManagerStoreProductsQueryKeys,
} from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/api/manager_sales_billing_store_point_of_sale.query_keys';
import type {
  ManagerStoreProductsSortOrder,
  Product,
  StoreInitialData,
} from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/types/manager_sales_billing_store_point_of_sale.types';
import { ManagerStorePointOfSaleDomainError } from '@/app/frontend_manager/manager_sales_billing/store_point_of_sale/utils/ManagerStorePointOfSaleDomainError';

const STORE_POS_STALE_TIME_MS = 60_000;
const STORE_POS_GC_TIME_MS = 300_000;

/**
 * @description Loads the paged product data used by the POS selector with tenant/branch/user cache isolation.
 * @edge-case placeholderData is preserved only within the active tenant/branch/user scope so switching sessions cannot leak stale products.
 */
export function useManagerStoreProductsQueries(
  currentPage: number,
  sortOrder: ManagerStoreProductsSortOrder,
  debouncedSearch: string,
  startDate: string,
  endDate: string,
  categoryFilter: string,
  stockFilter: string,
  _showToast: (msg: string, type: import('@/components/ui/manager_toast/ManagerToastTypes').ManagerToastType) => void,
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
    if (startDate) next.startDate = startDate;
    if (endDate) next.endDate = endDate;
    return next;
  }, [currentPage, debouncedSearch, categoryFilter, stockFilter, startDate, endDate, sortOrder]);
  const key = useMemo(() => ManagerStoreProductsQueryKeys.products(params, scope), [params, scope]);
  const productsQuery = useQuery({
    queryKey: key,
    queryFn: async () => {
      const response = await ManagerStoreProductsApi.fetchProducts(params);
      if (!response.success) {
        throw new ManagerStorePointOfSaleDomainError(response.message || t('TEXT_GENERIC_ERROR'), {
          statusCode: response.statusCode,
          errorCode: response.errorCode,
        });
      }
      return response.data;
    },
    initialData: initialData ? { products: initialData.products, total: initialData.products.length } : undefined,
    staleTime: STORE_POS_STALE_TIME_MS,
    gcTime: STORE_POS_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameStorePosScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
  const setProducts = useCallback(
    (updater: Product[] | ((previous: Product[]) => Product[])) =>
      queryClient.setQueryData<{ products: Product[]; total: number }>(key, (previous) => {
        const current = previous?.products ?? [];
        const products = typeof updater === 'function' ? updater(current) : updater;
        return { products, total: products.length };
      }),
    [key, queryClient],
  );
  const loadAll = useCallback(async () => {
    await productsQuery.refetch();
  }, [productsQuery]);
  return {
    products: productsQuery.data?.products ?? [],
    setProducts,
    isPending: productsQuery.isPending,
    isFetching: productsQuery.isFetching,
    isError: productsQuery.isError,
    error: productsQuery.error,
    loadAll,
  };
}
