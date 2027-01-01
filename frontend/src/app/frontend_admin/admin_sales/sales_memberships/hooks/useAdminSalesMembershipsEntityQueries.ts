"use client";
// RESPONSIBILITY: Fetches the tenant/user-scoped all-memberships list owned by this leaf only.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import {
  ADMIN_SALES_QUERY_KEYS,
  isSameMembershipsTenantScope,
  type AdminSalesMembershipsTenantScope,
} from '@/app/frontend_admin/admin_sales/sales_memberships/constants/AdminSalesMembershipsQueryKeys';
import { AdminSalesApi } from '@/app/frontend_admin/admin_sales/sales_memberships/api/admin_sales_memberships_api';

export function useAdminSalesMembershipsEntityQueries(params: {
  queryParams: Record<string, string>;
  range: string;
  selectedBranchId: string;
  enabled: boolean;
}) {
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminSalesMembershipsTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId: params.selectedBranchId, role: user?.role, userId: user?.id }),
    [params.selectedBranchId, user?.id, user?.role, user?.tenantId],
  );

  return useQuery({
    queryKey: ADMIN_SALES_QUERY_KEYS.scopedKey(
      tenantScope,
      'all-memberships',
      params.queryParams,
      params.range,
      params.selectedBranchId,
    ),
    queryFn: () => AdminSalesApi.fetchAllMemberships({ ...params.queryParams, range: params.range }),
    enabled: params.enabled,
    placeholderData: (previousData, previousQuery) =>
      isSameMembershipsTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 15,
  });
}
