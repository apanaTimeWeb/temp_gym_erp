// DATA FLOW: URL parameters → verified tenant/branch/user-scoped TanStack Query → ManagerDashboardOverviewApi → dashboard UI.
'use client';
import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerDashboardOverviewApi } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.api';
import {
  ManagerDashboardOverviewQueryKeys,
  type DashboardOverviewQueryTenantScope,
} from '@/app/frontend_manager/manager_dashboard/dashboard_overview/api/manager_dashboard_overview.query_keys';
import type { ManagerDashboardOverviewStats } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/types/manager_dashboard_overview.types';
import { ManagerDashboardOverviewDomainError } from '@/app/frontend_manager/manager_dashboard/dashboard_overview/utils/manager_dashboard_overview.domain_error';

const DASHBOARD_STATS_STALE_TIME_MS = 60_000;
const DASHBOARD_STATS_GC_TIME_MS = 5 * 60_000;

/** Derives tenant/branch/user scope asynchronously from verified server session identity. */
export function useDashboardOverviewTenantScope(): DashboardOverviewQueryTenantScope {
  const { user } = usePermissions();
  const branchId =
    user && 'branchId' in user && typeof user.branchId === 'string' ? user.branchId : null;
  return {
    tenantId: user?.tenantId ?? null,
    branchId,
    userId: user?.id ?? null,
  };
}

function isSameScopePrefix(previousKey: readonly unknown[] | undefined, scopeKey: readonly unknown[]): boolean {
  if (!previousKey || previousKey.length < scopeKey.length) return false;
  return scopeKey.every((segment, index) => previousKey[index] === segment);
}

/**
 * @description Fetches tenant-, branch-, and user-scoped dashboard overview KPIs, charts, and member widgets through TanStack Query.
 * @dependencies Uses ManagerDashboardOverviewApi, ManagerDashboardOverviewQueryKeys, usePermissions(), and ManagerDashboardOverviewDomainError.
 * @edge-case Throws ManagerDashboardOverviewDomainError on !response.success and guards placeholderData so stale data never leaks across session switches.
 */
export function useDashboardStatsQuery(params?: Record<string, string>) {
  const scope = useDashboardOverviewTenantScope();
  const scopeKey = ManagerDashboardOverviewQueryKeys.scopedAll(scope);

  return useQuery({
    queryKey: ManagerDashboardOverviewQueryKeys.stats(params, scope),
    queryFn: async () => {
      const response = await ManagerDashboardOverviewApi.fetchDashboardStats(params);
      if (!response.success || !response.data) {
        throw new ManagerDashboardOverviewDomainError(response.message);
      }
      return response.data;
    },
    staleTime: DASHBOARD_STATS_STALE_TIME_MS,
    gcTime: DASHBOARD_STATS_GC_TIME_MS,
    placeholderData: (previousData: ManagerDashboardOverviewStats | undefined, previousQuery) =>
      isSameScopePrefix(previousQuery?.queryKey, scopeKey) ? previousData : undefined,
  });
}
