"use client";
// RESPONSIBILITY: Queries the tenant-scoped Sales membership-report endpoint with an isolated cache key.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePermissions } from '@/lib/usePermissions';
import {
  ADMIN_SALES_QUERY_KEYS,
  isSameMembershipReportTenantScope,
  type AdminSalesMembershipReportTenantScope,
} from '@/app/frontend_admin/admin_sales/sales_membership_report/constants/AdminSalesMembershipReportQueryKeys';
import { AdminSalesApi } from '@/app/frontend_admin/admin_sales/sales_membership_report/api/admin_sales_membership_report_api';
import type { UseAdminSalesReportingQueriesParams } from '@/app/frontend_admin/admin_sales/sales_membership_report/types/AdminSalesMembershipReportReportingQueryTypes';

export function useAdminSalesReportingQueries({
  selectedBranchId,
  range,
  dateParams,
  search,
  enabled,
}: UseAdminSalesReportingQueriesParams) {
  const t = useTranslations();
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminSalesMembershipReportTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId: selectedBranchId, role: user?.role, userId: user?.id }),
    [selectedBranchId, user?.id, user?.role, user?.tenantId],
  );

  const membershipReport = useQuery({
    queryKey: ADMIN_SALES_QUERY_KEYS.scopedKey(
      tenantScope,
      'membership-report',
      { search },
      range,
      selectedBranchId,
      dateParams,
    ),
    queryFn: () =>
      AdminSalesApi.fetchMembershipReport(
        selectedBranchId,
        range,
        search || undefined,
        dateParams.startDate,
        dateParams.endDate,
      ),
    enabled,
    placeholderData: (previousData, previousQuery) =>
      isSameMembershipReportTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
  });

  return {
    membershipReport: membershipReport.data?.data?.report ?? [],
    membershipTotals: membershipReport.data?.data?.totals ?? { activeCount: 0, revenue: 0 },
    membershipReportStatus: membershipReport.status,
    membershipReportError: membershipReport.error ? t('sales.AdminRepair.requestFailed') : '',
    retryMembershipReport: membershipReport.refetch,
  };
}
