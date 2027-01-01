'use client';
// DATA FLOW: Notification UI intent → re-entry guard → stable UUIDv4 idempotency key → validated Messaging API response → scoped Query cache.
import { useMemo, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { superadminNotificationApi } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.api';
import {
  SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS,
  type SuperadminCommunicationNotificationsScope,
} from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/api/superadmin_communication_notifications.query_keys';
import { createSuperadminCommunicationNotificationsFormApiError } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/utils/SuperadminCommunicationNotificationsFormApiErrors';

import type { SuperadminNotification } from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/types/superadmin_communication_notifications.types';
import type { ApiResponse } from '@/lib/api';

type NotificationsQueryData = ApiResponse<SuperadminNotification[]>;
function reconcileReadNotification(
  previous: NotificationsQueryData | undefined,
  updated: SuperadminNotification,
): NotificationsQueryData | undefined {
  if (!previous?.data) return previous;
  return {
    ...previous,
    data: previous.data.map((notification) => (notification.id === updated.id ? updated : notification)),
  };
}

/**
 * @description Coordinates scoped notification read/read-all mutations with UUIDv4 idempotency and in-flight re-entry guards.
 * @dependencies Uses module-local API, scoped query keys, and safe error normalization.
 * @edge-case Preserves retry idempotency key until success, avoids double-submit, and reconciles only the active actor/tenant cache key.
 */
export function useSuperadminCommunicationNotificationsMutations(
  scope?: SuperadminCommunicationNotificationsScope | string | null,
) {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_communication_notifications');
  const queryKey = useMemo(
    () => SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS.scoped(scope),
    [scope],
  );
  const idempotencyKeysRef = useRef(new Map<string, string>());
  const getKey = (keyScope: string) => {
    const existing = idempotencyKeysRef.current.get(keyScope);
    if (existing) return existing;
    const key = crypto.randomUUID();
    idempotencyKeysRef.current.set(keyScope, key);
    return key;
  };
  const clearKey = (keyScope: string) => idempotencyKeysRef.current.delete(keyScope);

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await superadminNotificationApi.markNotificationRead(id, getKey(`read:${id}`));
      if (!response.success || !response.data) {
        throw createSuperadminCommunicationNotificationsFormApiError(
          response,
          t('ui.action_failed_retry'),
        );
      }
      return { response, id };
    },
    onSuccess: ({ response, id }) => {
      clearKey(`read:${id}`);
      queryClient.setQueryData<NotificationsQueryData>(queryKey, (previous) =>
        reconcileReadNotification(previous, response.data),
      );
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const response = await superadminNotificationApi.markAllNotificationsRead(getKey('read-all'));
      if (!response.success || !response.data) {
        throw createSuperadminCommunicationNotificationsFormApiError(
          response,
          t('ui.action_failed_retry'),
        );
      }
      return response;
    },
    onSuccess: (response) => {
      clearKey('read-all');
      queryClient.setQueryData<NotificationsQueryData>(queryKey, response);
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const markRead = (id: string) => {
    if (markReadMutation.isPending) return Promise.resolve(null);
    return markReadMutation.mutateAsync(id);
  };

  const markAllRead = () => {
    if (markAllReadMutation.isPending) return Promise.resolve(null);
    return markAllReadMutation.mutateAsync();
  };

  return {
    markRead,
    isMarkingRead: markReadMutation.isPending,
    markAllRead,
    isMarkingAllRead: markAllReadMutation.isPending,
  };
}
