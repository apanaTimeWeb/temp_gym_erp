// DATA FLOW: Module API → TanStack Query (tenant/branch/user scoped) → consuming module-owned UI.
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerSalesOverviewApi } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.api';
import {
  isSameSalesScope,
  ManagerSalesOverviewQueryKeys,
  type SalesQueryTenantScope,
} from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.query_keys';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewLocalDomainError';

const SALES_STALE_TIME_MS = 60_000;
const SALES_GC_TIME_MS = 300_000;

function useSalesTenantScope(): SalesQueryTenantScope {
  const { user } = usePermissions();
  return { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
}

function requireSalesData<T>(
  response: { success: true; data: T } | { success: false; message: string },
  fallbackMessage: string,
): T {
  if (!response.success) throw new ManagerInfrastructureDomainError(response.message || fallbackMessage);
  return response.data;
}

/** @description Queries the sales overview with tenant/branch/user cache isolation and scoped placeholderData. */
export function useSalesOverviewQuery(params?: Record<string, string>) {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  const scope = useSalesTenantScope();
  return useQuery({
    queryKey: ManagerSalesOverviewQueryKeys.overview(params, scope),
    queryFn: async () =>
      requireSalesData(await ManagerSalesOverviewApi.fetchSalesOverview(params), t('TEXT_GENERIC_ERROR')).monthlyRevenue,
    staleTime: SALES_STALE_TIME_MS,
    gcTime: SALES_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameSalesScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
}

/** @description Queries membership report data and preserves server pagination totals within the active scope. */
export function useMembershipReportQuery(params?: Record<string, string>) {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  const scope = useSalesTenantScope();
  return useQuery({
    queryKey: ManagerSalesOverviewQueryKeys.membershipReport(params, scope),
    queryFn: async () => {
      const data = requireSalesData(await ManagerSalesOverviewApi.fetchMembershipReport(params), t('TEXT_GENERIC_ERROR'));
      return {
        report: data.report,
        totals: data.totals,
        total: data.total ?? data.report.length,
      };
    },
    staleTime: SALES_STALE_TIME_MS,
    gcTime: SALES_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameSalesScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
}

/** @description Queries pending payments with tenant/branch/user cache isolation and scoped placeholderData. */
export function usePendingPaymentsQuery(params?: Record<string, string>) {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  const scope = useSalesTenantScope();
  return useQuery({
    queryKey: ManagerSalesOverviewQueryKeys.pendingPayments(params, scope),
    queryFn: async () => {
      const data = requireSalesData(await ManagerSalesOverviewApi.fetchPendingPayments(params), t('TEXT_GENERIC_ERROR'));
      return { members: data.members, total: data.total, totalCount: data.totalCount ?? data.members.length };
    },
    staleTime: SALES_STALE_TIME_MS,
    gcTime: SALES_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameSalesScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
}

/** @description Queries all memberships with tenant/branch/user cache isolation and scoped placeholderData. */
export function useAllMembershipsQuery(params?: Record<string, string>) {
  const t = useTranslations('MANAGER_SALES_OVERVIEW');
  const scope = useSalesTenantScope();
  return useQuery({
    queryKey: ManagerSalesOverviewQueryKeys.allMemberships(params, scope),
    queryFn: async () => {
      const data = requireSalesData(await ManagerSalesOverviewApi.fetchAllMemberships(params), t('TEXT_GENERIC_ERROR'));
      return { members: data.members, total: data.total };
    },
    staleTime: SALES_STALE_TIME_MS,
    gcTime: SALES_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameSalesScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
}
