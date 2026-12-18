// DATA FLOW: Module API → TanStack Query or typed query result → consuming module-owned UI.
'use client';
import { useQuery } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerReportsOverviewApi } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.api';
import { ManagerReportsOverviewQueryKeys } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.query_keys';

const REPORTS_STALE_TIME_MS = 60_000;
const REPORTS_GC_TIME_MS = 300_000;

/**
 * @description Owns the Manager Reports summary server-state query for a selected date range with tenant/user cache isolation.
 * @dependencies Uses ManagerReportsOverviewApi, ManagerReportsOverviewQueryKeys, and ManagerInfrastructureDomainError.
 * @edge-case Query identity changes with tenant/user scope and date range so switching cannot reuse stale summary data.
 */
export function useManagerReportsOverviewSummaryQuery(dateRange: string) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  return useQuery({
    queryKey: ManagerReportsOverviewQueryKeys.summary({ range: dateRange }, scope),
    queryFn: async () => {
      const response = await ManagerReportsOverviewApi.fetchReportsSummary({ range: dateRange });
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || 'Unable to load report summary');
      return response.data;
    },
    staleTime: REPORTS_STALE_TIME_MS,
    gcTime: REPORTS_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });
}
