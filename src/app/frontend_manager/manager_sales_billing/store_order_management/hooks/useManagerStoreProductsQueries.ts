// DATA FLOW: Order route URL state → leaf-owned orders query → order table and receipt actions.
'use client';
import { useCallback, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerStoreProductsApi } from '@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.api';
import { ManagerStoreProductsQueryKeys } from '@/app/frontend_manager/manager_sales_billing/store_order_management/api/manager_sales_billing_store_order_management.query_keys';
import type { StoreInitialData, ManagerStoreProductsSortOrder } from '@/app/frontend_manager/manager_sales_billing/store_order_management/types/manager_sales_billing_store_order_management.types';

const STORE_ORDERS_STALE_TIME_MS = 60_000;
const STORE_ORDERS_GC_TIME_MS = 300_000;

/**
 * @description Loads the paged order records shown by store order management with tenant/user cache isolation and TanStack Query status.
 * @dependencies Uses ManagerStoreProductsApi, ManagerStoreProductsQueryKeys, ManagerInfrastructureDomainError, and TanStack Query.
 * @edge-case Missing or failed API data throws ManagerInfrastructureDomainError; initialData is used only when supplied by the route.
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
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const orderParams = useMemo(() => ({ page: String(currentPage), limit: '10', search: debouncedSearch, startDate, endDate, sortOrder }), [currentPage, debouncedSearch, startDate, endDate, sortOrder]);
  const ordersQuery = useQuery({
    queryKey: ManagerStoreProductsQueryKeys.orders(orderParams, scope),
    queryFn: async () => {
      const response = await ManagerStoreProductsApi.fetchOrders(orderParams);
      if (!response.success || !response.data) throw new ManagerInfrastructureDomainError(response.message || 'Unable to load orders');
      return response.data;
    },
    initialData: initialData ? { orders: initialData.orders, total: initialData.totalOrders } : undefined,
    staleTime: STORE_ORDERS_STALE_TIME_MS,
    gcTime: STORE_ORDERS_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
  const loadAll = useCallback(async () => { await ordersQuery.refetch(); }, [ordersQuery]);
  return { orders: ordersQuery.data?.orders ?? [], totalOrders: ordersQuery.data?.total ?? 0, isPending: ordersQuery.isPending, isError: ordersQuery.isError, error: ordersQuery.error, loadAll };
}
