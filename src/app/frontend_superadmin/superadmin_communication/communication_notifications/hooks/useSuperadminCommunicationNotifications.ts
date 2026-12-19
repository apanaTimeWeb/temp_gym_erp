'use client';
// DATA FLOW: Session scope & Messaging notification API → TanStack Query → notification state → scoped read mutations → authoritative query cache.
// RESPONSIBILITY: Owns actor/tenant-scoped notification server state, read actions, and WebSocket recovery orchestration.

import { useCallback, useEffect, useMemo } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { superadminNotificationApi } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.api';
import {
  buildSuperadminCommunicationNotificationsScopeKey,
  SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.query_keys';
import { useSuperadminCommunicationNotificationsMutations } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotificationsMutations';
import { useSuperadminCommunicationNotificationsSocketEvent } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotificationsSocketEvent';
import { createSuperadminCommunicationNotificationsFormApiError } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/utils/SuperadminCommunicationNotificationsFormApiErrors';

/**
 * @description Owns scoped notification server-state retrieval, visibility/focus recovery, WebSocket live refresh, and read mutations.
 * @dependencies Requires TanStack Query, usePermissions, the feature-owned Notifications API, and the approved global socket adapter.
 * @edge-case Isolates cache by actor/tenant scope; visibility/focus recovery refetches only while visible; socket events recover via HTTP query invalidation.
 */
export function useSuperadminCommunicationNotifications() {
  const { user } = usePermissions();
  const queryClient = useQueryClient();
  const scope = useMemo(
    () => ({
      tenantId: user?.tenantId ?? null,
      userId: user?.id ?? null,
      role: user?.role ?? null,
    }),
    [user?.id, user?.role, user?.tenantId],
  );
  const scopeKey = useMemo(
    () => buildSuperadminCommunicationNotificationsScopeKey(scope),
    [scope],
  );
  const queryKey = useMemo(
    () => SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS.scoped(scope),
    [scope],
  );

  const query = useQuery({
    queryKey,
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === scopeKey ? previousData : undefined,
    queryFn: async () => {
      const response = await superadminNotificationApi.fetchNotifications();
      if (!response.success) throw createSuperadminCommunicationNotificationsFormApiError(response);
      return response;
    },
  });
  const mutations = useSuperadminCommunicationNotificationsMutations(scope);
  const refetchNotifications = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey });
  }, [queryClient, queryKey]);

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
    refetch: () => queryClient.refetchQueries({ queryKey }),
  };
}
