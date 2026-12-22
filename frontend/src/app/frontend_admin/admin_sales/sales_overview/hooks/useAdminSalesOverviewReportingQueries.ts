"use client";
// RESPONSIBILITY: Fetches tenant/user-scoped Sales Overview and referral-source datasets only.
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { usePermissions } from '@/lib/usePermissions';
import {
  ADMIN_SALES_QUERY_KEYS,
  isSameOverviewTenantScope,
  type AdminSalesOverviewTenantScope,
} from '@/app/frontend_admin/admin_sales/sales_overview/constants/AdminSalesOverviewQueryKeys';
import { AdminSalesApi } from '@/app/frontend_admin/admin_sales/sales_overview/api/admin_sales_overview_api';
import type { UseAdminSalesReportingQueriesParams } from '@/app/frontend_admin/admin_sales/sales_overview/types/AdminSalesOverviewReportingQueryTypes';

export function useAdminSalesReportingQueries({
  selectedBranchId,
  range,
  dateParams,
  enabled,
}: UseAdminSalesReportingQueriesParams) {
  const t = useTranslations();
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminSalesOverviewTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId: selectedBranchId, role: user?.role, userId: user?.id }),
    [selectedBranchId, user?.id, user?.role, user?.tenantId],
  );

  const overview = useQuery({
    queryKey: ADMIN_SALES_QUERY_KEYS.scopedKey(tenantScope, 'overview', range, selectedBranchId, dateParams),
    queryFn: () => AdminSalesApi.fetchOverview(selectedBranchId, range, dateParams.startDate, dateParams.endDate),
    enabled,
    placeholderData: (previousData, previousQuery) =>
      isSameOverviewTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
  });

  const referrals = useQuery({
    queryKey: ADMIN_SALES_QUERY_KEYS.scopedKey(tenantScope, 'referrals', range, selectedBranchId, dateParams),
    queryFn: () => AdminSalesApi.fetchReferralSources(selectedBranchId, range, dateParams.startDate, dateParams.endDate),
    enabled,
    placeholderData: (previousData, previousQuery) =>
      isSameOverviewTenantScope(previousQuery?.queryKey, tenantScope) ? previousData : undefined,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 15,
  });

  return {
    overviewData: overview.data?.data?.monthlyRevenue ?? [],
    overviewStatus: overview.status,
    overviewError: overview.error ? t('sales.AdminRepair.requestFailed') : '',
    retryOverview: overview.refetch,
    referralData: referrals.data?.data ?? [],
    referralStatus: referrals.status,
    referralError: referrals.error ? t('sales.AdminRepair.requestFailed') : '',
    retryReferrals: referrals.refetch,
  };
}
