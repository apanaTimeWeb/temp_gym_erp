// DATA FLOW: Order route URL state + scoped session identity → leaf-owned orders query → order table and receipt actions.
'use client';
import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.api';
import {
  isSameStoreOrderScope,
  ManagerStoreProductsQueryKeys,
} from '@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.query_keys';
import type {
  ManagerStoreProductsSortOrder,
  StoreInitialData,
} from '@/app/frontend_manager/manager_sales_billing/store_order_management/types/manager_sales_billing_store_order_management.types';
import { ManagerStoreOrderManagementDomainError } from '@/app/frontend_manager/manager_sales_billing/store_order_management/utils/ManagerStoreOrderManagementDomainError';

const STORE_ORDERS_STALE_TIME_MS = 60_000;
const STORE_ORDERS_GC_TIME_MS = 300_000;

/**
 * @description Loads the paged order records shown by store order management with tenant/branch/user cache isolation.
 * @dependencies Uses ManagerStoreProductsApi, ManagerStoreProductsQueryKeys, usePermissions, ManagerStoreOrderManagementDomainError, and TanStack Query.
 * @edge-case placeholderData is preserved only within the active tenant/branch/user scope so switching sessions never leaks stale orders.
 */
export function useManagerStoreProductsQueries(
  currentPage: number,
  sortOrder: ManagerStoreProductsSortOrder,
  debouncedSearch: string,
  startDate: string,
  endDate: string,
  _categoryFilter: string,
  _stockFilter: string,
  _showToast: (msg: string, type: import('@/components/ui/manager_toast/ManagerToastTypes').ManagerToastType) => void,
  initialData?: StoreInitialData | null,
) {
  const t = useTranslations('MANAGER_STORE_PRODUCTS');
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  const orderParams = useMemo(() => {
    const params: Record<string, string> = {
      page: String(currentPage),
      limit: '10',
      sortOrder,
    };
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return params;
  }, [currentPage, debouncedSearch, startDate, endDate, sortOrder]);
  const ordersQuery = useQuery({
    queryKey: ManagerStoreProductsQueryKeys.orders(orderParams, scope),
    queryFn: async () => {
      const response = await ManagerStoreProductsApi.fetchOrders(orderParams);
      if (!response.success || !response.data) {
        throw new ManagerStoreOrderManagementDomainError(response.message || t('TEXT_GENERIC_ERROR'), {
          statusCode: response.success ? undefined : response.statusCode,
          errorCode: response.success ? undefined : response.errorCode,
        });
      }
      return response.data;
    },
    initialData: initialData ? { orders: initialData.orders, total: initialData.totalOrders } : undefined,
    staleTime: STORE_ORDERS_STALE_TIME_MS,
    gcTime: STORE_ORDERS_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameStoreOrderScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
  const loadAll = useCallback(async () => {
    await ordersQuery.refetch();
  }, [ordersQuery]);
  return {
    orders: ordersQuery.data?.orders ?? [],
    totalOrders: ordersQuery.data?.total ?? 0,
    isPending: ordersQuery.isPending,
    isError: ordersQuery.isError,
    error: ordersQuery.error,
    loadAll,
  };
}
