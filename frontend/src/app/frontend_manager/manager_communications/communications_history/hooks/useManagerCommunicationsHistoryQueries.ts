// DATA FLOW: Verified session identity + URL-backed history filters → tenant-scoped TanStack Query v5 → History table & KPIs.
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_history/api/manager_communications_communications_history.api';
import {
  ManagerCommunicationsCampaignsQueryKeys,
  type HistoryQueryTenantScope,
} from '@/app/frontend_manager/manager_communications/communications_history/api/manager_communications_communications_history.query_keys';
import { COMM_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_communications/communications_history/constants/manager_communications_campaigns_shared.constants';
import { ManagerCommunicationsHistoryDomainError } from '@/app/frontend_manager/manager_communications/communications_history/utils/manager_communications_history.domain_error';

const CAMPAIGNS_STALE_TIME_MS = 120_000;
const KPIS_STALE_TIME_MS = 300_000;
const HISTORY_GC_TIME_MS = 600_000;

/** Derives tenant/user scope from verified server session hook (never synchronous null getUser()). */
export function useHistoryTenantScope(): HistoryQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

/**
 * @description Fetches tenant-scoped communications-history campaigns and KPI summary with partial-failure isolation and scope-guarded placeholderData.
 */
export function useManagerCommunicationsCampaignsQueries(
  search: string,
  channel: string,
  page: number,
  providedScope?: HistoryQueryTenantScope,
) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const resolvedScope = useHistoryTenantScope();
  const scope = providedScope ?? resolvedScope;

  const campaignsQuery = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.campaigns({ search, channel, page, limit: COMM_ITEMS_PER_PAGE }, scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchCampaigns({
        search,
        channel,
        page: String(page),
        limit: String(COMM_ITEMS_PER_PAGE),
      });
      if (!response.success) {
        throw new ManagerCommunicationsHistoryDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response;
    },
    staleTime: CAMPAIGNS_STALE_TIME_MS,
    gcTime: HISTORY_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) => {
      const prevKey = previousQuery?.queryKey;
      const sameScope =
        Array.isArray(prevKey) &&
        prevKey[2] === (scope.tenantId ?? 'anon-tenant') &&
        prevKey[3] === (scope.branchId ?? 'all') &&
        prevKey[4] === (scope.userId ?? 'anon');
      return sameScope ? previousData : undefined;
    },
  });

  const kpisQuery = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.kpis(scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchCommunicationKPIs();
      if (!response.success) {
        throw new ManagerCommunicationsHistoryDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response;
    },
    staleTime: KPIS_STALE_TIME_MS,
    gcTime: HISTORY_GC_TIME_MS,
  });

  return {
    scope,
    campaigns: campaignsQuery.data?.data?.campaigns ?? [],
    campaignsTotal: campaignsQuery.data?.data?.total ?? 0,
    campaignsLoading: campaignsQuery.isPending,
    campaignsError: campaignsQuery.isError,
    campaignsErrorValue: campaignsQuery.error,
    kpis: kpisQuery.data?.data,
    kpisLoading: kpisQuery.isPending,
    kpisIsError: kpisQuery.isError,
    kpisError: kpisQuery.error,
    retryKpis: kpisQuery.refetch,
    retryCampaigns: campaignsQuery.refetch,
  };
}
