// DATA FLOW: Module API → TanStack Query (tenant/branch/user scoped) → consuming module-owned UI.
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerReportsOverviewApi } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.api';
import {
  isSameReportsScope,
  ManagerReportsOverviewQueryKeys,
} from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.query_keys';
import { ManagerReportsOverviewDomainError } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/utils/ManagerReportsOverviewDomainError';

const REPORTS_STALE_TIME_MS = 60_000;
const REPORTS_GC_TIME_MS = 300_000;

/**
 * @description Owns the Manager Reports summary server-state query for a selected date range with tenant/branch/user cache isolation.
 * @dependencies Uses ManagerReportsOverviewApi, ManagerReportsOverviewQueryKeys, usePermissions, and ManagerReportsOverviewDomainError.
 * @edge-case placeholderData is preserved only within the exact same tenant/branch/user scope so switching sessions cannot leak stale summaries.
 */
export function useManagerReportsOverviewSummaryQuery(dateRange: string) {
  const t = useTranslations('MANAGER_REPORTS_OVERVIEW');
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
  return useQuery({
    queryKey: ManagerReportsOverviewQueryKeys.summary({ range: dateRange }, scope),
    queryFn: async () => {
      const response = await ManagerReportsOverviewApi.fetchReportsSummary({ range: dateRange });
      if (!response.success) {
        throw new ManagerReportsOverviewDomainError(response.message || t('ERROR_LOAD_FALLBACK'), {
          statusCode: response.statusCode,
          errorCode: response.errorCode,
        });
      }
      return response.data;
    },
    staleTime: REPORTS_STALE_TIME_MS,
    gcTime: REPORTS_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameReportsScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
}
