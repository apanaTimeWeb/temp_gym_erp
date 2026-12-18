// DATA FLOW: Automations API → automation-list query → automation editor cards.
'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.api';
import { ManagerCommunicationsCampaignsQueryKeys } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.query_keys';

const AUTOMATIONS_GC_TIME_MS = 5 * 60 * 1000;

export function useManagerCommunicationsCampaignsQueries() {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  const query = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.automations(scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchAutomations();
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response.data;
    },
    staleTime: 300_000,
    gcTime: AUTOMATIONS_GC_TIME_MS,
    placeholderData: keepPreviousData,
  });

  return {
    automations: query.data ?? [],
    automationsLoading: query.isPending,
    automationsError: query.isError,
    automationsErrorValue: query.error,
    retryAutomations: query.refetch,
  };
}
