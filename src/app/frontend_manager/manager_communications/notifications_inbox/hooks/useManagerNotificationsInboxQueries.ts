// DATA FLOW: Module API → tenant-scoped TanStack Query → consuming module-owned UI.
'use client';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerNotificationsInboxApi } from '@/app/frontend_manager/manager_communications/notifications_inbox/api/manager_notifications_inbox.api';
import { ManagerNotificationsInboxQueryKeys } from '@/app/frontend_manager/manager_communications/notifications_inbox/api/manager_notifications_inbox.query_keys';

const INBOX_LIST_STALE_TIME_MS = 30_000;
const INBOX_KPIS_STALE_TIME_MS = 60_000;
const INBOX_GC_TIME_MS = 5 * 60_000;

/**
 * @description Owns tenant-scoped Manager Notifications list and KPI TanStack Query server state.
 * @dependencies Uses ManagerNotificationsInboxApi, ManagerNotificationsInboxQueryKeys, getUser(), and ManagerInfrastructureDomainError.
 * @edge-case Throws ManagerInfrastructureDomainError on !response.success so real backend errors surface without raw JS details.
 */
export function useManagerNotificationsInboxQueries(queryParams: { search: string; type: string; priority: string; status: string }) {
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };

  const listQuery = useQuery({
    queryKey: ManagerNotificationsInboxQueryKeys.list(queryParams, scope),
    queryFn: async () => {
      const response = await ManagerNotificationsInboxApi.fetchManagerNotificationsInbox(queryParams);
      if (!response.success || !response.data) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response.data;
    },
    staleTime: INBOX_LIST_STALE_TIME_MS,
    gcTime: INBOX_GC_TIME_MS,
    placeholderData: keepPreviousData,
  });

  const kpiQuery = useQuery({
    queryKey: ManagerNotificationsInboxQueryKeys.kpis(scope),
    queryFn: async () => {
      const response = await ManagerNotificationsInboxApi.fetchNotificationKPIs();
      if (!response.success || !response.data) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response.data;
    },
    staleTime: INBOX_KPIS_STALE_TIME_MS,
    gcTime: INBOX_GC_TIME_MS,
  });

  return { listQuery, kpiQuery };
}
