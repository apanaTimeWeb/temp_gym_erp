"use client";
// RESPONSIBILITY: Coordinates Trainer notification server state, URL-synced filters, read-state mutations, reconnect recovery, and realtime events.
// DATA FLOW: Notifications API + URL SearchParams -> TanStack Query -> filtered list & category summaries.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { getUser } from '@/lib/api';

import { fetchTrainerNotifications } from '@/app/frontend_trainer/trainer_account/account_notifications/api/TrainerAccountNotificationsNotificationsApi';
import { TRAINER_ACCOUNT_NOTIFICATIONS_API } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import { useTrainerAccountNotificationsDebounce } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsDebounce';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/TrainerAccountNotificationsuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/TrainerAccountNotificationsuseTrainerInfrastructureIdempotencyKey';
import { useTrainerInfrastructureSocketEvent } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/TrainerAccountNotificationsuseTrainerInfrastructureSocketEvent';
import { useTrainerNotificationsMutations } from '@/app/frontend_trainer/trainer_account/account_notifications/hooks/useTrainerAccountNotificationsNotificationsMutations';
import { TRAINER_NOTIFICATIONS_PAGE_LIMIT } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsConstants';
import { TRAINER_NOTIFICATIONS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsQueryKeys';
import type { TrainerNotificationsTrainerNotificationItem, TrainerNotificationsTrainerNotificationType } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

export type TrainerNotificationsReadFilter = 'all' | 'unread';
export type TrainerNotificationsCategoryFilter = 'ALL' | TrainerNotificationsTrainerNotificationType;

function resolveTypeFilter(raw: string | null): TrainerNotificationsCategoryFilter {
  if (raw === 'MEMBER' || raw === 'WORKOUT' || raw === 'ATTENDANCE' || raw === 'SYSTEM') return raw;
  return 'ALL';
}

/**
 * @description Coordinates Trainer notifications fetching, realtime socket recovery, URL-backed filters, and idempotent read mutations.
 * @dependencies Uses notifications API, TanStack Query v5, URL search params, and WET socket/idempotency hooks.
 * @edge-case Preserves stable Idempotency-Key retries, offline recovery on reconnect/visibility, and zero setState inside useEffect bodies.
 */
export const useTrainerNotificationsLogic = () => {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const t = useTranslations('TRAINER_NOTIFICATIONS');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [localSearch, setLocalSearch] = useState(() => searchParams?.get('search') ?? '');
  const debouncedSearch = useTrainerAccountNotificationsDebounce(localSearch, 300);
  const actionKeys = useTrainerInfrastructureIdempotencyKey();
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const [markAsReadPendingId, setMarkAsReadPendingId] = useState<string | null>(null);

  const user = getUser();
  const hasUser = Boolean(user);
  const tenantId = user?.activeTenantId ?? user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(
    () => (hasUser ? { tenantId, userId } : undefined),
    [hasUser, tenantId, userId],
  );
  const readFilter: TrainerNotificationsReadFilter = searchParams?.get('filter') === 'unread' ? 'unread' : 'all';
  const typeFilter = resolveTypeFilter(searchParams?.get('type') ?? null);

  const updateUrlParam = useCallback((key: string, value: string, defaultValue: string) => {
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    if (!value || value === defaultValue) params.delete(key);
    else params.set(key, value);
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  // Effect contract: sync debounced search query to URL once stabilized while preserving manual Clear Filters resets.
  useEffect(() => {
    const urlSearch = searchParams?.get('search') ?? '';
    if (debouncedSearch === localSearch && debouncedSearch !== urlSearch) {
      updateUrlParam('search', debouncedSearch.trim(), '');
    }
  }, [debouncedSearch, localSearch, searchParams, updateUrlParam]);

  const listQuery = useInfiniteQuery({
    queryKey: TRAINER_NOTIFICATIONS_QUERY_KEYS.lists(scope),
    initialPageParam: 1,
    queryFn: ({ pageParam }) => fetchTrainerNotifications(pageParam, TRAINER_NOTIFICATIONS_PAGE_LIMIT),
    getNextPageParam: (lastPage, pages) => (lastPage.notifications.length >= TRAINER_NOTIFICATIONS_PAGE_LIMIT ? pages.length + 1 : undefined),
  });

  const notifications: TrainerNotificationsTrainerNotificationItem[] = listQuery.data?.pages.flatMap((page) => page.notifications) ?? [];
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

  const clearFilters = useCallback(() => {
    setLocalSearch('');
    const params = new URLSearchParams(searchParams?.toString() ?? '');
    params.delete('search');
    params.delete('filter');
    params.delete('type');
    router.replace(params.size ? `${pathname}?${params.toString()}` : pathname, { scroll: false });
  }, [pathname, router, searchParams]);

  return {
    notifications, unreadCount: notifications.filter((n) => n.unread).length,
    isPending: listQuery.isPending, isError: listQuery.isError, isSuccess: listQuery.isSuccess,
    hasMore: Boolean(listQuery.hasNextPage), loadingMore: listQuery.isFetchingNextPage,
    loadMore: useCallback(() => { void listQuery.fetchNextPage(); }, [listQuery]),
    retry: useCallback(() => { void listQuery.refetch(); }, [listQuery]),
    retryPending: listQuery.isRefetching,
    markAllAsRead, markAsRead, isOnline,
    markAsReadPending: Boolean(markAsReadPendingId), markAsReadPendingId, markAllAsReadPending,
    offlineMessage: t('TEXT_OFFLINE_CONNECTION'),
    readFilter, setReadFilter: (v: TrainerNotificationsReadFilter) => updateUrlParam('filter', v, 'all'),
    typeFilter, setTypeFilter: (v: TrainerNotificationsCategoryFilter) => updateUrlParam('type', v, 'ALL'),
    searchQuery: localSearch, debouncedSearchQuery: debouncedSearch, setSearchQuery: setLocalSearch, clearFilters,
  };
};
