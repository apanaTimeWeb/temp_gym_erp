"use client";
// RESPONSIBILITY: Fetches the tenant/user-scoped pending-payments list owned by this leaf only.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import {
  ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS,
  isSamePendingPaymentsTenantScope,
  type AdminSalesPendingPaymentsTenantScope,
} from '@/app/frontend_admin/admin_sales/sales_pending_payments/constants/AdminSalesPendingPaymentsQueryKeys';
import { AdminSalesPendingPaymentsApi } from '@/app/frontend_admin/admin_sales/sales_pending_payments/api/admin_sales_pending_payments_api';

export function useAdminSalesPendingPaymentsEntityQueries(params: { queryParams: Record<string, string>; enabled: boolean }) {
  const { user } = usePermissions();
  const branchId = params.queryParams.branchId ?? 'all';
  const tenantScope = useMemo<AdminSalesPendingPaymentsTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId, role: user?.role, userId: user?.id }),
    [branchId, user?.id, user?.role, user?.tenantId],
  );

  return useQuery({
    queryKey: ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.scopedKey(tenantScope, 'pending-payments', params.queryParams),
    queryFn: () => AdminSalesPendingPaymentsApi.fetchPendingPayments(params.queryParams),
    enabled: params.enabled,
    placeholderData: (previousData, previousQuery) =>
      isSamePendingPaymentsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });
}
