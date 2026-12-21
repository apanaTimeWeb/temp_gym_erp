"use client";
// RESPONSIBILITY: Owns TanStack Query state and notification mutations for the Admin notification page.
// DATA FLOW: AdminNotificationsApi → TanStack Query → AdminNotificationsClient → AdminNotificationsList

import { ADMIN_NOTIFICATIONS_QUERY_KEYS, type AdminNotificationsQueryTenantScope } from '@/app/frontend_admin/admin_communication/communication_notifications_center/constants/AdminCommunicationNotificationsCenterQueryKeys';
import { useLocale } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AdminNotificationsApi } from '@/app/frontend_admin/admin_communication/communication_notifications_center/api/admin_communication_notifications_center_api';
import { useAdminNotificationsMutations } from '@/app/frontend_admin/admin_communication/communication_notifications_center/hooks/useAdminCommunicationNotificationsCenterMutations';
import { useAdminNavigationLayoutWebSocketEvent } from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutWebSocketProvider';
import { mapAdminNotificationToItem } from '@/app/frontend_admin/admin_communication/communication_notifications_center/utils/AdminCommunicationNotificationsCenterFormatters';
import { usePermissions } from '@/lib/usePermissions';

function isSameNotificationsTenantScope(
  previousKey: readonly unknown[] | undefined,
  currentScope: AdminNotificationsQueryTenantScope,
): boolean {
  if (!previousKey || previousKey[1] !== 'scope') return false;
  return previousKey[2] === (currentScope.tenantId ?? 'default') && previousKey[3] === (currentScope.userId ?? 'anonymous');
}

/** @description useAdminNotificationsPage: Owns TanStack Query state and notification mutations for the Admin notification page. @dependencies Consumes AdminNotificationsQueryKeys, AdminNotificationsApi, useAdminNotificationsMutations, AdminNotificationsTypes. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @returns The hook’s typed data, state, actions, and recovery handlers. */
export const useAdminNotificationsPage = () => {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminNotificationsQueryTenantScope>(
    () => ({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const scopedBaseKey = useMemo(() => ADMIN_NOTIFICATIONS_QUERY_KEYS.scopedKey(tenantScope), [tenantScope]);
  const notificationsQuery = useQuery({
    queryKey: ADMIN_NOTIFICATIONS_QUERY_KEYS.scopedKey(tenantScope, 'list'),
    queryFn: () => AdminNotificationsApi.fetchNotifications(),
    staleTime: 1000 * 60,
    placeholderData: (prev, previousQuery) =>
      isSameNotificationsTenantScope(previousQuery?.queryKey, tenantScope) ? prev : undefined,
  });

  const handleSocketNotification = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: scopedBaseKey });
  }, [queryClient, scopedBaseKey]);
  const websocketConnected = useAdminNavigationLayoutWebSocketEvent('NOTIFICATION_RECEIVED', handleSocketNotification);

  const previousWebsocketConnectedRef = useRef(false);
  // EFFECT: Revalidates tenant-scoped notifications when the WebSocket reconnects.
  useEffect(() => {
    if (websocketConnected && !previousWebsocketConnectedRef.current) {
      void queryClient.invalidateQueries({ queryKey: scopedBaseKey });
    }
    previousWebsocketConnectedRef.current = websocketConnected;
  }, [queryClient, scopedBaseKey, websocketConnected]);

  // EFFECT: Recovers authoritative notification state after tab visibility/focus changes.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void queryClient.invalidateQueries({ queryKey: scopedBaseKey });
      }
    };
    window.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleVisibility);
    return () => {
      window.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleVisibility);
    };
  }, [queryClient, scopedBaseKey]);

  const notifications = (notificationsQuery.data?.data ?? []).map((notification) => mapAdminNotificationToItem(notification, locale));

  const { markAsRead, markAllAsRead, markAllAsReadMutation } = useAdminNotificationsMutations();

  return {
    notifications,
    status: notificationsQuery.status,
    error: notificationsQuery.error,
    isError: notificationsQuery.isError,
    retry: notificationsQuery.refetch,
    markAllAsRead,
    isMarkAllPending: markAllAsReadMutation.isPending,
    markAsRead,
  };
};
