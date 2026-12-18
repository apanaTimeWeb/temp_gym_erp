// DATA FLOW: Feature API → TanStack Query v5 hooks → ManagerSupportTicketsLogic.
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerSupportTicketsApi } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.api';
import { ManagerSupportTicketsQueryKeys } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.query_keys';

const SUPPORT_TICKETS_STALE_TIME_MS = 60_000;
const SUPPORT_TICKETS_GC_TIME_MS = 300_000;

/**
 * @description Loads tenant- and user-scoped support tickets and KPI metrics from the backend API.
 * @dependencies Uses ManagerSupportTicketsApi, ManagerSupportTicketsQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real API failures surface rather than mock fallbacks.
 */
export function useManagerSupportTicketsQueries(status?: string, category?: string) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  const ticketsQuery = useQuery({
    queryKey: ManagerSupportTicketsQueryKeys.list(status, category, scope),
    queryFn: async () => {
      const response = await ManagerSupportTicketsApi.fetchTickets(status, category);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message || 'Unable to load support tickets');
      }
      return response.data ?? [];
    },
    staleTime: SUPPORT_TICKETS_STALE_TIME_MS,
    gcTime: SUPPORT_TICKETS_GC_TIME_MS,
    placeholderData: (previousData) => previousData,
  });

  const kpisQuery = useQuery({
    queryKey: ManagerSupportTicketsQueryKeys.kpis(scope),
    queryFn: async () => {
      const response = await ManagerSupportTicketsApi.fetchKPIs();
      if (!response.success || !response.data) {
        throw new ManagerInfrastructureDomainError(response.message || 'Unable to load support statistics');
      }
      return response.data;
    },
    staleTime: SUPPORT_TICKETS_STALE_TIME_MS,
    gcTime: SUPPORT_TICKETS_GC_TIME_MS,
  });

  return { ticketsQuery, kpisQuery };
}
