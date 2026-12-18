// DATA FLOW: URL parameters → tenant-scoped TanStack Query → ManagerDashboardOverviewApi → dashboard UI.
'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerDashboardOverviewApi } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import { ManagerDashboardOverviewQueryKeys } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.query_keys';

const DASHBOARD_STATS_STALE_TIME_MS = 60_000;
const DASHBOARD_STATS_GC_TIME_MS = 5 * 60_000;

/**
 * @description Fetches tenant-scoped dashboard overview KPIs, charts, and member widgets through TanStack Query.
 * @dependencies Uses ManagerDashboardOverviewApi, ManagerDashboardOverviewQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real backend errors surface and keeps previous range data while refetching.
 */
export function useDashboardStatsQuery(params?: Record<string, string>) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  return useQuery({
    queryKey: ManagerDashboardOverviewQueryKeys.stats(params, scope),
    queryFn: async () => {
      const response = await ManagerDashboardOverviewApi.fetchDashboardStats(params);
      if (!response.success || !response.data) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response.data;
    },
    staleTime: DASHBOARD_STATS_STALE_TIME_MS,
    gcTime: DASHBOARD_STATS_GC_TIME_MS,
    placeholderData: keepPreviousData,
  });
}
