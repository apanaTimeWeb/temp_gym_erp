"use client";
// RESPONSIBILITY: Queries only Store Sales order records and summary.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SALES_STORE_SALES_QUERY_KEYS } from '@/app/frontend_admin/admin_sales/sales_store_sales/constants/AdminSalesStoreSalesQueryKeys';
import { AdminSalesStoreSalesApi } from '@/app/frontend_admin/admin_sales/sales_store_sales/api/admin_sales_store_sales_api';

export function useAdminSalesStoreSalesEntityQueries(params: {
  queryParams: Record<string, string>;
  summaryParams: Record<string, string>;
  enabled: boolean;
}) {
  const { user } = usePermissions();
  const scopeId = user?.id ?? user?.email ?? 'session';

  const orders = useQuery({
    queryKey: ADMIN_SALES_STORE_SALES_QUERY_KEYS.scopedKey(scopeId, 'store-orders', params.queryParams),
    queryFn: () => AdminSalesStoreSalesApi.fetchStoreOrders(params.queryParams),
    enabled: params.enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });

  const summary = useQuery({
    queryKey: ADMIN_SALES_STORE_SALES_QUERY_KEYS.scopedKey(scopeId, 'store-summary', params.summaryParams),
    queryFn: () => AdminSalesStoreSalesApi.fetchStoreSummary(params.summaryParams),
    enabled: params.enabled,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });

  return { orders, summary };
}
