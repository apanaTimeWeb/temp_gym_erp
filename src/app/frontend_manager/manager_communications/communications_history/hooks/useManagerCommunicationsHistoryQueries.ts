// DATA FLOW: URL-backed history filters → tenant-scoped campaign/KPI queries → History-owned table and cards.
'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_history/api/manager_communications_communications_history.api';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_history/api/manager_communications_communications_history.query_keys';
import { COMM_ITEMS_PER_PAGE } from '@/app/frontend_manager/manager_communications/communications_history/constants/manager_communications_campaigns_shared.constants';

const CAMPAIGNS_STALE_TIME_MS = 120_000;
const KPIS_STALE_TIME_MS = 300_000;
const HISTORY_GC_TIME_MS = 600_000;

/**
 * @description Fetches tenant-scoped communications-history campaigns and KPI summary as independent TanStack Query resources.
 * @dependencies Uses ManagerCommunicationsCampaignsApi, ManagerCommunicationsCampaignsQueryKeys, and getUser().
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real backend errors surface without raw JS details.
 */
export function useManagerCommunicationsCampaignsQueries(search: string, channel: string, page: number) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  const campaignsQuery = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.campaigns({ search, channel, page, limit: COMM_ITEMS_PER_PAGE }, scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchCampaigns({ search, channel, page: String(page), limit: String(COMM_ITEMS_PER_PAGE) });
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    staleTime: CAMPAIGNS_STALE_TIME_MS,
    gcTime: HISTORY_GC_TIME_MS,
    placeholderData: keepPreviousData,
  });

  const kpisQuery = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.kpis(scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchCommunicationKPIs();
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    staleTime: KPIS_STALE_TIME_MS,
    gcTime: HISTORY_GC_TIME_MS,
  });

  return {
    campaigns: campaignsQuery.data?.data?.campaigns ?? [],
    campaignsTotal: campaignsQuery.data?.data?.total ?? 0,
    campaignsLoading: campaignsQuery.isPending,
    campaignsError: campaignsQuery.isError,
    campaignsErrorValue: campaignsQuery.error,
    kpis: kpisQuery.data?.data,
    kpisError: kpisQuery.error,
    retryCampaigns: campaignsQuery.refetch,
  };
}
