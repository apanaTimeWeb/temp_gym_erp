"use client";
// RESPONSIBILITY: Coordinates Trainer notification server state, read-state mutations, reconnect recovery, and realtime events.
// DATA FLOW: Notifications API + URL Filter Hook -> TanStack Query -> filtered list & category summaries.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { fetchTrainerNotifications } from '@/app/frontend_trainer/trainer_account/account_notifications/api/TrainerAccountNotificationsNotificationsApi';
import { TRAINER_ACCOUNT_NOTIFICATIONS_API } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/TrainerAccountNotificationsuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/TrainerAccountNotificationsuseTrainerInfrastructureIdempotencyKey';
import { useTrainerInfrastructureSocketEvent } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/TrainerAccountNotificationsuseTrainerInfrastructureSocketEvent';
import { useTrainerAccountNotificationsFilters } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsNotificationsFilters';
import { useTrainerNotificationsMutations } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsNotificationsMutations';
import { TRAINER_NOTIFICATIONS_PAGE_LIMIT } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsConstants';
import { TRAINER_NOTIFICATIONS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsQueryKeys';
import type { TrainerNotificationsTrainerNotificationItem } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

/**
 * @description Coordinates Trainer notifications fetching, realtime socket recovery, URL-backed server filters, and idempotent read mutations.
 * @dependencies Uses notifications API, verified session identity (usePermissions), TanStack Query v5, URL filter hook, and WET socket/idempotency hooks.
 * @edge-case Uses authoritative meta.hasNextPage when available, forwards filter/type/search server-side, preserves stable Idempotency-Key retries, and recovers missed socket alerts.
 */
export const useTrainerNotificationsLogic = () => {
  const queryClient = useQueryClient();
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  const { user } = usePermissions();
  const filters = useTrainerAccountNotificationsFilters();
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const actionKeys = useTrainerInfrastructureIdempotencyKey();
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const [markAsReadPendingId, setMarkAsReadPendingId] = useState<string | null>(null);

  const hasUser = Boolean(user);
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(
    () => (hasUser ? { tenantId, branchId: null, userId } : undefined),
    [hasUser, tenantId, userId],
  );

  const listQuery = useInfiniteQuery({
    queryKey: TRAINER_NOTIFICATIONS_QUERY_KEYS.filteredList(scope, filters.activeFilters),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      fetchTrainerNotifications(pageParam, TRAINER_NOTIFICATIONS_PAGE_LIMIT, filters.activeFilters),
    getNextPageParam: (lastPage, pages) => {
      if (lastPage.meta) return lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined;
      return lastPage.notifications.length >= TRAINER_NOTIFICATIONS_PAGE_LIMIT ? pages.length + 1 : undefined;
    },
  });

  const notifications: TrainerNotificationsTrainerNotificationItem[] = listQuery.data?.pages.flatMap((page) => page.notifications) ?? [];
  const totalCount =
    listQuery.data?.pages[0]?.total ??
    listQuery.data?.pages[0]?.meta?.total ??
    notifications.length;
  const { markAsRead: markNotificationAsRead, markAllAsRead: markEveryNotificationAsRead, markAllAsReadPending } = useTrainerNotificationsMutations();
  const recover = useCallback(() => { void queryClient.invalidateQueries({ queryKey: TRAINER_NOTIFICATIONS_QUERY_KEYS.lists(scope) }); }, [queryClient, scope]);

  useTrainerInfrastructureSocketEvent(TRAINER_ACCOUNT_NOTIFICATIONS_API.WS_ENDPOINT, 'connect', recover);
  useTrainerInfrastructureSocketEvent(TRAINER_ACCOUNT_NOTIFICATIONS_API.WS_ENDPOINT, 'notification.received', recover);

  // Effect contract: subscribe to browser connectivity and visibility changes to recover missed socket notifications.
  useEffect(() => {
    const handleOnline = () => { setIsOnline(true); recover(); };
    const handleOffline = () => setIsOnline(false);
    const handleVisibilityChange = () => { if (document.visibilityState === 'visible') recover(); };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [recover]);

  const markAsRead = useCallback((id: string) => {
    if (markAsReadPendingId) return;
    const actionId = `mark-notification-read-${id}`;
    const key = actionKeys.begin(actionId);
    setMarkAsReadPendingId(id);
    void markNotificationAsRead({ id, idempotencyKey: key })
      .then((response) => { actionKeys.clear(actionId); showSuccess(response.message, actionId); })
      .catch((error: unknown) => showError(error, `${actionId}-error`))
      .finally(() => setMarkAsReadPendingId(null));
  }, [actionKeys, markAsReadPendingId, markNotificationAsRead, showError, showSuccess]);

  const markAllAsRead = useCallback(() => {
    if (markAllAsReadPending) return;
    const actionId = 'mark-all-notifications-read';
    const key = actionKeys.begin(actionId);
    void markEveryNotificationAsRead(key)
      .then((response) => { actionKeys.clear(actionId); showSuccess(response.message, actionId); })
      .catch((error: unknown) => showError(error, `${actionId}-error`));
  }, [actionKeys, markAllAsReadPending, markEveryNotificationAsRead, showError, showSuccess]);

  return {
    notifications,
    totalCount,
    unreadCount: notifications.filter((n) => n.unread).length,
    isPending: listQuery.isPending,
    isError: listQuery.isError,
    isSuccess: listQuery.isSuccess,
    hasMore: Boolean(listQuery.hasNextPage),
    loadingMore: listQuery.isFetchingNextPage,
    loadMore: useCallback(() => { void listQuery.fetchNextPage(); }, [listQuery]),
    retry: useCallback(() => { void listQuery.refetch(); }, [listQuery]),
    retryPending: listQuery.isRefetching,
    markAllAsRead,
    markAsRead,
    isOnline,
    markAsReadPending: Boolean(markAsReadPendingId),
    markAsReadPendingId,
    markAllAsReadPending,
    offlineMessage: t('TEXT_OFFLINE_CONNECTION'),
    readFilter: filters.readFilter,
    setReadFilter: filters.setReadFilter,
    typeFilter: filters.typeFilter,
    setTypeFilter: filters.setTypeFilter,
    searchQuery: filters.searchQuery,
    debouncedSearchQuery: filters.debouncedSearchQuery,
    setSearchQuery: filters.setSearchQuery,
    clearFilters: filters.clearFilters,
  };
};
