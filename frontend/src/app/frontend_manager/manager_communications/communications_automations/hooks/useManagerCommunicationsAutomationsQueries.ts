// DATA FLOW: Verified session identity → TanStack Query v5 automations query → automation editor cards.
'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerCommunicationsCampaignsApi } from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.api';
import {
  ManagerCommunicationsCampaignsQueryKeys,
  type AutomationsQueryTenantScope,
} from '@/app/frontend_manager/manager_communications/communications_automations/api/manager_communications_communications_automations.query_keys';
import { ManagerCommunicationsAutomationsDomainError } from '@/app/frontend_manager/manager_communications/communications_automations/utils/manager_communications_automations.domain_error';

const AUTOMATIONS_GC_TIME_MS = 5 * 60 * 1000;

/** Derives tenant/user scope from the verified server session hook (never synchronous null getUser()). */
export function useAutomationsTenantScope(): AutomationsQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

export function useManagerCommunicationsCampaignsQueries(providedScope?: AutomationsQueryTenantScope) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const resolvedScope = useAutomationsTenantScope();
  const scope = providedScope ?? resolvedScope;

  const query = useQuery({
    queryKey: ManagerCommunicationsCampaignsQueryKeys.automations(scope),
    queryFn: async () => {
      const response = await ManagerCommunicationsCampaignsApi.fetchAutomations();
      if (!response.success) {
        throw new ManagerCommunicationsAutomationsDomainError(response.message || t('TEXT_GENERIC_ERROR'));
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
