// DATA FLOW: Feature API → TanStack Query v5 hooks → ManagerSupportTicketsLogic.
'use client';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerSupportTicketsApi } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.api';
import { ManagerSupportTicketsQueryKeys } from '@/app/frontend_manager/manager_help_support/support_tickets/api/manager_support_tickets.query_keys';
import { ManagerSupportTicketsDomainError } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsDomainError';

const SUPPORT_TICKETS_STALE_TIME_MS = 60_000;
const SUPPORT_TICKETS_GC_TIME_MS = 300_000;

function isSameScope(previousKey: readonly unknown[] | undefined, nextScope: readonly unknown[]): boolean {
  if (!previousKey || previousKey.length < nextScope.length) return false;
  return nextScope.every((segment, index) => Object.is(previousKey[index], segment));
}

/**
 * @description Loads tenant-, branch-, and user-scoped support tickets and KPI metrics from the backend API.
 * @dependencies Uses ManagerSupportTicketsApi, ManagerSupportTicketsQueryKeys, usePermissions(), and ManagerSupportTicketsDomainError.
 * @edge-case Scope-guards placeholderData and throws ManagerSupportTicketsDomainError on !response.success rather than falling back to mocks.
 */
export function useManagerSupportTicketsQueries(status?: string, category?: string) {
  const { user } = usePermissions();
  const scope = {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
  const scopedPrefix = ManagerSupportTicketsQueryKeys.scopedAll(scope);

  const ticketsQuery = useQuery({
    queryKey: ManagerSupportTicketsQueryKeys.list(status, category, scope),
    queryFn: async () => {
      const response = await ManagerSupportTicketsApi.fetchTickets(status, category);
      if (!response.success) {
        throw new ManagerSupportTicketsDomainError(
          response.message || 'Unable to load support tickets',
          response.validationErrors,
          response.statusCode,
        );
      }
      return response.data ?? [];
    },
    staleTime: SUPPORT_TICKETS_STALE_TIME_MS,
    gcTime: SUPPORT_TICKETS_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameScope(previousQuery?.queryKey, scopedPrefix) ? previousData : undefined,
  });

  const kpisQuery = useQuery({
    queryKey: ManagerSupportTicketsQueryKeys.kpis(scope),
    queryFn: async () => {
      const response = await ManagerSupportTicketsApi.fetchKPIs();
      if (!response.success || !response.data) {
        throw new ManagerSupportTicketsDomainError(
          response.message || 'Unable to load support statistics',
          response.success ? undefined : response.validationErrors,
          response.success ? undefined : response.statusCode,
        );
      }
      return response.data;
    },
    staleTime: SUPPORT_TICKETS_STALE_TIME_MS,
    gcTime: SUPPORT_TICKETS_GC_TIME_MS,
  });

  return { ticketsQuery, kpisQuery };
}
