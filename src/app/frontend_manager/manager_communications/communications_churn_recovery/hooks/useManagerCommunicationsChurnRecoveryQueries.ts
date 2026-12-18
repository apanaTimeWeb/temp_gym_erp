// DATA FLOW: Churn-recovery APIs → tenant-scoped TanStack Queries → churn-recovery table and KPIs.
'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.query_keys';

const CHURN_MEMBERS_STALE_TIME_MS = 1000 * 60 * 3;
const CHURN_KPIS_STALE_TIME_MS = 1000 * 60 * 5;
const CHURN_GC_TIME_MS = 1000 * 60 * 10;

/**
 * @description Coordinates tenant-scoped TanStack Query fetching and retry state for churned members and churn KPIs.
 * @dependencies Uses ManagerCommunicationsCampaignsApi, ManagerCommunicationsCampaignsQueryKeys, and getUser().
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real backend errors surface clearly.
 */
export function useManagerCommunicationsCampaignsChurnRecoveryQueries() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  const membersQuery = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.churnMembers(scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchChurnedMembers();
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    staleTime: CHURN_MEMBERS_STALE_TIME_MS,
    gcTime: CHURN_GC_TIME_MS,
    placeholderData: keepPreviousData,
  });

  const kpisQuery = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.churnKpis(scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchChurnKPIs();
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response;
    },
    staleTime: CHURN_KPIS_STALE_TIME_MS,
    gcTime: CHURN_GC_TIME_MS,
  });

  const retryChurn = async () => {
    await Promise.all([membersQuery.refetch(), kpisQuery.refetch()]);
  };

  return {
    churnedMembers: membersQuery.data?.data ?? [],
    churnLoading: membersQuery.isPending,
    churnError: membersQuery.isError,
    churnErrorValue: membersQuery.error,
    churnKPIs: kpisQuery.data?.data ?? undefined,
    churnKPIError: kpisQuery.error,
    retryChurn,
  };
}
