'use client';
// DATA FLOW: Messaging notification API → TanStack Query → notification popover state → feature-owned read mutations → authoritative query cache.
// RESPONSIBILITY: Owns notification server state, read actions, and WebSocket recovery orchestration for the Superadmin Messaging feature.


import { useCallback, useEffect } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { superadminNotificationApi } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.api';
import { SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.query_keys';
import { useSuperadminCommunicationNotificationsMutations } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotificationsMutations';
import { useSuperadminCommunicationNotificationsSocketEvent } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotificationsSocketEvent';
import { createSuperadminCommunicationNotificationsFormApiError } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/utils/SuperadminCommunicationNotificationsFormApiErrors';

/**
 * @description Owns notification server-state retrieval, visibility/focus recovery, WebSocket live refresh, and read mutations.
 * @dependencies Requires TanStack Query, the feature-owned Notifications API, and the approved global socket adapter.
 * @edge-case Visibility/focus recovery refetches only while the document is visible; socket events always recover via HTTP query invalidation.
 */
export function useSuperadminCommunicationNotifications() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS.notifications,
    queryFn: async () => {
      const response = await superadminNotificationApi.fetchNotifications();
      if (!response.success) throw createSuperadminCommunicationNotificationsFormApiError(response);
      return response;
    },
  });
  const mutations = useSuperadminCommunicationNotificationsMutations();
  const refetchNotifications = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS.notifications });
  }, [queryClient]);

  useSuperadminCommunicationNotificationsSocketEvent(refetchNotifications);

  // EFFECT: recovers missed notifications on window focus or document visibility return; listeners clean up on unmount.
  useEffect(() => {
    const handleRecovery = () => {
      if (document.visibilityState === 'visible') refetchNotifications();
    };
    document.addEventListener('visibilitychange', handleRecovery);
    window.addEventListener('focus', handleRecovery);
    return () => {
      document.removeEventListener('visibilitychange', handleRecovery);
      window.removeEventListener('focus', handleRecovery);
    };
  }, [refetchNotifications]);

  return {
    notifications: query.data?.data ?? [],
    unreadCount: (query.data?.data ?? []).filter((notification) => !notification.read).length,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    isFetching: query.isFetching,
    markRead: mutations.markRead,
    isMarkingRead: mutations.isMarkingRead,
    markAllRead: mutations.markAllRead,
    isMarkingAllRead: mutations.isMarkingAllRead,
    refetch: () => queryClient.refetchQueries({ queryKey: SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS.notifications }),
  };
}
