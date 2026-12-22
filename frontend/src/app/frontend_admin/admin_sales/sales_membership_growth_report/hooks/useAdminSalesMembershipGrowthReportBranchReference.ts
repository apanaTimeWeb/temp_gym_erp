"use client";
// RESPONSIBILITY: Provides tenant-scoped branch reference options for the growth report filter.
// DATA FLOW: usePermissions + BranchReferenceApi → TanStack Query → branch dropdown.

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import { ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/constants/AdminSalesMembershipGrowthReportQueryKeys';
import { AdminSalesMembershipGrowthReportBranchReferenceApi } from '@/app/frontend_admin/admin_sales/sales_membership_growth_report/api/admin_sales_membership_growth_report_branch_reference_api';

export function useAdminSalesMembershipGrowthReportBranchReference() {
  const { user } = usePermissions();
  const tenantScope = useMemo(
    () => ({ tenantId: user?.tenantId, branchId: 'all', role: user?.role, userId: user?.id }),
    [user?.id, user?.role, user?.tenantId],
  );
  return useQuery({
    queryKey: ADMIN_SALES_MEMBERSHIP_GROWTH_REPORT_QUERY_KEYS.scopedKey(tenantScope, 'branch-reference'),
    queryFn: async () => (await AdminSalesMembershipGrowthReportBranchReferenceApi.fetchReportBranchReferences()).data?.items ?? [],
    staleTime: 300_000,
  });
}
