"use client";
// DATA FLOW: Notification action -> useTrainerNotificationsMutations -> module API -> scoped query invalidation -> notification UI.
// RESPONSIBILITY: Owns Trainer notification read-state mutations and tenant-scoped Query invalidation.
import { useCallback, useMemo } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import {
  markTrainerNotificationsAllTrainerNotificationsRead,
  markTrainerNotificationsTrainerNotificationRead,
} from '@/app/frontend_trainer/trainer_account/account_notifications/api/TrainerAccountNotificationsNotificationsApi';
import { TRAINER_NOTIFICATIONS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsQueryKeys';
import type { TrainerNotificationsMarkReadMutationVariables } from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsMutationTypes';

/**
 * @description Orchestrates Trainer notification read-state mutations with tenant-scoped cache invalidation.
 * @dependencies Notifications API, query key factory, verified session identity (usePermissions), and TanStack Query v5.
 * @edge-case Invalidates only the owning trainer/tenant notification cache keys without retaining optimistic state.
 */
export function useTrainerNotificationsMutations() {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const hasUser = Boolean(user);
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(
    () => (hasUser ? { tenantId, branchId: null, userId } : undefined),
    [hasUser, tenantId, userId],
  );

  const invalidateLists = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRAINER_NOTIFICATIONS_QUERY_KEYS.lists(scope) });
  }, [queryClient, scope]);

  const markReadMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: TrainerNotificationsMarkReadMutationVariables) =>
      markTrainerNotificationsTrainerNotificationRead(id, idempotencyKey),
    onSuccess: invalidateLists,
  });

  const markAllMutation = useMutation({
    mutationFn: (idempotencyKey: string) =>
      markTrainerNotificationsAllTrainerNotificationsRead(idempotencyKey),
    onSuccess: invalidateLists,
  });

  return {
    markAsRead: useCallback(
      (variables: TrainerNotificationsMarkReadMutationVariables) => markReadMutation.mutateAsync(variables),
      [markReadMutation],
    ),
    markAsReadPending: markReadMutation.isPending,
    markAllAsRead: useCallback(
      (idempotencyKey: string) => markAllMutation.mutateAsync(idempotencyKey),
      [markAllMutation],
    ),
    markAllAsReadPending: markAllMutation.isPending,
  };
}
