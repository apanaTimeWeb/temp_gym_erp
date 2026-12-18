"use client";
// RESPONSIBILITY: Fetches the pending-payments list owned by this leaf only.
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS } from '@/app/frontend_admin/admin_sales/sales_pending_payments/constants/AdminSalesPendingPaymentsQueryKeys';
import { AdminSalesPendingPaymentsApi } from '@/app/frontend_admin/admin_sales/sales_pending_payments/api/admin_sales_pending_payments_api';

export function useAdminSalesPendingPaymentsEntityQueries(params: { queryParams: Record<string, string>; enabled: boolean }) {
  const { user } = usePermissions();
  const scopeId = user?.id ?? user?.email ?? 'session';

  return useQuery({
    queryKey: ADMIN_SALES_PENDING_PAYMENTS_QUERY_KEYS.scopedKey(scopeId, 'pending-payments', params.queryParams),
    queryFn: () => AdminSalesPendingPaymentsApi.fetchPendingPayments(params.queryParams),
    enabled: params.enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    retry: 2,
  });
}
