"use client";
// RESPONSIBILITY: Queries tenant/user-scoped Store Sales order records and summary only.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import {
  ADMIN_SALES_STORE_SALES_QUERY_KEYS,
  isSameStoreSalesTenantScope,
  type AdminSalesStoreSalesTenantScope,
} from '@/app/frontend_admin/admin_sales/sales_store_sales/constants/AdminSalesStoreSalesQueryKeys';
import { AdminSalesStoreSalesApi } from '@/app/frontend_admin/admin_sales/sales_store_sales/api/admin_sales_store_sales_api';

export function useAdminSalesStoreSalesEntityQueries(params: {
  queryParams: Record<string, string>;
  summaryParams: Record<string, string>;
  enabled: boolean;
}) {
  const { user } = usePermissions();
  const branchId = params.queryParams.branchId ?? params.summaryParams.branchId ?? 'all';
  const tenantScope = useMemo<AdminSalesStoreSalesTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId, role: user?.role, userId: user?.id }),
    [branchId, user?.id, user?.role, user?.tenantId],
  );

  const orders = useQuery({
    queryKey: ADMIN_SALES_STORE_SALES_QUERY_KEYS.scopedKey(tenantScope, 'store-orders', params.queryParams),
    queryFn: () => AdminSalesStoreSalesApi.fetchStoreOrders(params.queryParams),
    enabled: params.enabled,
    placeholderData: (previousData, previousQuery) =>
      isSameStoreSalesTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });

  const summary = useQuery({
    queryKey: ADMIN_SALES_STORE_SALES_QUERY_KEYS.scopedKey(tenantScope, 'store-summary', params.summaryParams),
    queryFn: () => AdminSalesStoreSalesApi.fetchStoreSummary(params.summaryParams),
    enabled: params.enabled,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });

  return { orders, summary };
}
