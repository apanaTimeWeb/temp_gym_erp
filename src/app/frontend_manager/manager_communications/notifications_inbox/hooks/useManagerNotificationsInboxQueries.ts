// DATA FLOW: Verified session identity → tenant-scoped TanStack Query v5 → Notifications inbox UI.
'use client';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerNotificationsInboxApi } from '@/app/frontend_manager/manager_communications/notifications_inbox/api/manager_notifications_inbox.api';
import {
  ManagerNotificationsInboxQueryKeys,
  type NotificationsInboxQueryTenantScope,
} from '@/app/frontend_manager/manager_communications/notifications_inbox/api/manager_notifications_inbox.query_keys';
import { ManagerNotificationsInboxDomainError } from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/manager_notifications_inbox.domain_error';

const INBOX_LIST_STALE_TIME_MS = 30_000;
const INBOX_KPIS_STALE_TIME_MS = 60_000;
const INBOX_GC_TIME_MS = 5 * 60_000;

/** Derives tenant/user scope from verified server session hook (never synchronous null getUser()). */
export function useNotificationsInboxTenantScope(): NotificationsInboxQueryTenantScope {
  const { user } = usePermissions();
  return {
    tenantId: user?.tenantId ?? null,
    branchId: null,
    userId: user?.id ?? null,
  };
}

/**
 * @description Owns tenant-scoped Manager Notifications list and KPI TanStack Query v5 server state with scope-guarded placeholderData.
 */
export function useManagerNotificationsInboxQueries(
  queryParams: { search: string; type: string; priority: string; status: string },
  providedScope?: NotificationsInboxQueryTenantScope,
) {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  const resolvedScope = useNotificationsInboxTenantScope();
  const scope = providedScope ?? resolvedScope;

  const listQuery = useQuery({
    queryKey: ManagerNotificationsInboxQueryKeys.list(queryParams, scope),
    queryFn: async () => {
      const response = await ManagerNotificationsInboxApi.fetchManagerNotificationsInbox(queryParams);
      if (!response.success || !response.data) {
        throw new ManagerNotificationsInboxDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      }
      return response.data;
    },
    staleTime: INBOX_LIST_STALE_TIME_MS,
    gcTime: INBOX_GC_TIME_MS,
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

  const kpiQuery = useQuery({
    queryKey: ManagerNotificationsInboxQueryKeys.kpis(scope),
    queryFn: async () => {
      const response = await ManagerNotificationsInboxApi.fetchNotificationKPIs();
      if (!response.success || !response.data) {
        throw new ManagerNotificationsInboxDomainError(response.message || t('COPY_KPI_ERROR'));
      }
      return response.data;
    },
    staleTime: INBOX_KPIS_STALE_TIME_MS,
    gcTime: INBOX_GC_TIME_MS,
  });

  return { scope, listQuery, kpiQuery };
}
