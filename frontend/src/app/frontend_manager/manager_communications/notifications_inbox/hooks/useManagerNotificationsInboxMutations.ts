// DATA FLOW: User action → UUIDv4 idempotent mutations → tenant-scoped invalidation & localized toast feedback.
'use client';
import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/manager_confirm_provider/ManagerConfirmProvider';

import { ManagerNotificationsInboxApi } from '@/app/frontend_manager/manager_communications/notifications_inbox/api/manager_notifications_inbox.api';
import {
  ManagerNotificationsInboxQueryKeys,
  type NotificationsInboxQueryTenantScope,
} from '@/app/frontend_manager/manager_communications/notifications_inbox/api/manager_notifications_inbox.query_keys';
import { MANAGER_NOTIFICATION_DELETE_ACTION } from '@/app/frontend_manager/manager_communications/notifications_inbox/constants/manager_notifications_inbox_shared.constants';
import { ManagerNotificationsInboxDomainError } from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/manager_notifications_inbox.domain_error';
import {
  showManagerNotificationsInboxErrorToast,
  showManagerNotificationsInboxSuccessToast,
} from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/manager_notifications_inbox.error_toast';
import { createNotificationsIdempotencyKey } from '@/app/frontend_manager/manager_communications/notifications_inbox/utils/manager_notifications_inbox.idempotency';

/**
 * @description Owns notification read/delete mutations with confirmation dialog, double-submit guard, UUIDv4 idempotency reuse, and tenant-scoped reconciliation.
 */
export function useManagerNotificationsInboxMutations(scope: NotificationsInboxQueryTenantScope = {}) {
  const t = useTranslations('MANAGER_NOTIFICATIONS_INBOX');
  const { confirm } = useConfirm();
  const queryClient = useQueryClient();
  const intentKeysRef = useRef(new Map<string, string>());
  const invalidate = useCallback(
    () => queryClient.invalidateQueries({ queryKey: ManagerNotificationsInboxQueryKeys.scopedAll(scope) }),
    [queryClient, scope],
  );

  const readMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerNotificationsInboxApi.markNotificationRead(id, idempotencyKey);
      if (!response.success) throw new ManagerNotificationsInboxDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response;
    },
    onSuccess: (response, variables) => {
      showManagerNotificationsInboxSuccessToast(response.message, `manager-notifications-mark-read-${variables.id}`);
      if (intentKeysRef.current.get(`read:${variables.id}`) === variables.idempotencyKey) {
        intentKeysRef.current.delete(`read:${variables.id}`);
      }
      void invalidate();
    },
    onError: (error, variables) => {
      showManagerNotificationsInboxErrorToast(error, `manager-notifications-mark-read-${variables.id}`, t('TEXT_GENERIC_ERROR'));
    },
  });

  const readAllMutation = useMutation({
    mutationFn: async ({ idempotencyKey }: { idempotencyKey: string }) => {
      const response = await ManagerNotificationsInboxApi.markAllNotificationsRead(idempotencyKey);
      if (!response.success) throw new ManagerNotificationsInboxDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response;
    },
    onSuccess: (response, variables) => {
      showManagerNotificationsInboxSuccessToast(response.message, 'manager-notifications-mark-all-read');
      if (intentKeysRef.current.get('read-all') === variables.idempotencyKey) {
        intentKeysRef.current.delete('read-all');
      }
      void invalidate();
    },
    onError: (error) => {
      showManagerNotificationsInboxErrorToast(error, 'manager-notifications-mark-all-read', t('TEXT_GENERIC_ERROR'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerNotificationsInboxApi.deleteNotification(id, idempotencyKey);
      if (!response.success) throw new ManagerNotificationsInboxDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response;
    },
    onSuccess: (response, variables) => {
      showManagerNotificationsInboxSuccessToast(response.message, `manager-notifications-delete-${variables.id}`);
      if (intentKeysRef.current.get(`delete:${variables.id}`) === variables.idempotencyKey) {
        intentKeysRef.current.delete(`delete:${variables.id}`);
      }
      void invalidate();
    },
    onError: (error, variables) => {
      showManagerNotificationsInboxErrorToast(error, `manager-notifications-delete-${variables.id}`, t('TEXT_GENERIC_ERROR'));
    },
  });

  const saving = readMutation.isPending || readAllMutation.isPending || deleteMutation.isPending;

  const handleDelete = useCallback(async (id: string) => {
    if (deleteMutation.isPending) return;
    const confirmed = await confirm({
      title: t('DELETE_NOTIFICATION_TITLE'),
      message: t('DELETE_NOTIFICATION_MESSAGE'),
      confirmText: t(MANAGER_NOTIFICATION_DELETE_ACTION),
      cancelText: t('KEEP_NOTIFICATION'),
      type: 'danger',
    });
    if (!confirmed) return;
    const idempotencyKey = intentKeysRef.current.get(`delete:${id}`) ?? createNotificationsIdempotencyKey();
    intentKeysRef.current.set(`delete:${id}`, idempotencyKey);
    try {
      await deleteMutation.mutateAsync({ id, idempotencyKey });
    } catch {
      // Surfaced via onError toast while retaining key for retry.
    }
  }, [confirm, deleteMutation, t]);

  const handleMarkRead = useCallback(async (id: string) => {
    if (readMutation.isPending) return;
    const idempotencyKey = intentKeysRef.current.get(`read:${id}`) ?? createNotificationsIdempotencyKey();
    intentKeysRef.current.set(`read:${id}`, idempotencyKey);
    try {
      await readMutation.mutateAsync({ id, idempotencyKey });
    } catch {
      // Surfaced via onError toast while retaining key for retry.
    }
  }, [readMutation]);

  const handleMarkAllRead = useCallback(async () => {
    if (readAllMutation.isPending) return;
    const idempotencyKey = intentKeysRef.current.get('read-all') ?? createNotificationsIdempotencyKey();
    intentKeysRef.current.set('read-all', idempotencyKey);
    try {
      await readAllMutation.mutateAsync({ idempotencyKey });
    } catch {
      // Surfaced via onError toast while retaining key for retry.
    }
  }, [readAllMutation]);

  return { handleMarkRead, handleMarkAllRead, handleDelete, saving };
}
