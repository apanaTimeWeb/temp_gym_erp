// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_sales_billing/sales_overview/utils/ManagerSalesOverviewLocalDomainError';
import { ManagerSalesOverviewApi } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.api';
import { ManagerSalesOverviewQueryKeys } from '@/app/frontend_manager/manager_sales_billing/sales_overview/api/manager_sales_overview.query_keys';

const SALES_STALE_TIME_MS = 60_000;
const SALES_GC_TIME_MS = 300_000;

function useSalesTenantScope() {
  const user = getUser();
  return { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
}

function requireSalesData<T>(response: { success: true; data: T } | { success: false; message: string }): T {
  if (!response.success) throw new ManagerInfrastructureDomainError(response.message || 'Unable to load sales data.');
  return response.data;
}

/** @description Queries the sales overview with tenant/user cache isolation and rejects resolved API failure envelopes. */
export function useSalesOverviewQuery(params?: Record<string, string>) {
  const scope = useSalesTenantScope();
  return useQuery({
    queryKey: ManagerSalesOverviewQueryKeys.overview(params, scope),
    queryFn: async () => requireSalesData(await ManagerSalesOverviewApi.fetchSalesOverview(params)).monthlyRevenue,
    staleTime: SALES_STALE_TIME_MS,
    gcTime: SALES_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}

/** @description Queries membership report data and preserves the server's total-count metadata. */
export function useMembershipReportQuery(params?: Record<string, string>) {
  const scope = useSalesTenantScope();
  return useQuery({
    queryKey: ManagerSalesOverviewQueryKeys.membershipReport(params, scope),
    queryFn: async () => {
      const data = requireSalesData(await ManagerSalesOverviewApi.fetchMembershipReport(params));
      return {
        report: data.report,
        totals: data.totals,
        total: data.total ?? data.report.length,
      };
    },
    staleTime: SALES_STALE_TIME_MS,
    gcTime: SALES_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}

/** @description Queries pending payments and rejects resolved API failure envelopes. */
export function usePendingPaymentsQuery(params?: Record<string, string>) {
  const scope = useSalesTenantScope();
  return useQuery({
    queryKey: ManagerSalesOverviewQueryKeys.pendingPayments(params, scope),
    queryFn: async () => {
      const data = requireSalesData(await ManagerSalesOverviewApi.fetchPendingPayments(params));
      return { members: data.members, total: data.total };
    },
    staleTime: SALES_STALE_TIME_MS,
    gcTime: SALES_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}

/** @description Queries all memberships and rejects resolved API failure envelopes. */
export function useAllMembershipsQuery(params?: Record<string, string>) {
  const scope = useSalesTenantScope();
  return useQuery({
    queryKey: ManagerSalesOverviewQueryKeys.allMemberships(params, scope),
    queryFn: async () => {
      const data = requireSalesData(await ManagerSalesOverviewApi.fetchAllMemberships(params));
      return { members: data.members, total: data.total };
    },
    staleTime: SALES_STALE_TIME_MS,
    gcTime: SALES_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}
