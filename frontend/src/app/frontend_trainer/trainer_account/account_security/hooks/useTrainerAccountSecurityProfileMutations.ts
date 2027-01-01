"use client";
// DATA FLOW: Password form intent → useTrainerAccountSecurityProfileMutations → module API → scoped query invalidation → UI
// RESPONSIBILITY: Owns Trainer Security password mutation and tenant-scoped cache invalidation.
import { useCallback, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { TrainerAccountSecurityApi } from '@/app/frontend_trainer/trainer_account/account_security/api/TrainerAccountSecurityProfileApi';
import { TRAINER_ACCOUNT_SECURITY_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_security/utils/TrainerAccountSecurityProfileQueryKeys';
import type { TrainerAccountSecurityPasswordMutationVariables } from '@/app/frontend_trainer/trainer_account/account_security/types/TrainerAccountSecurityProfileMutationTypes';

/**
 * @description Owns password update mutation commands with scoped Query cache invalidation.
 * @dependencies TrainerAccountSecurityApi, usePermissions() session scope, and the canonical security query-key registry.
 * @edge-case Password material is never stored in Query cache or client state.
 */
export function useTrainerAccountSecurityProfileMutations() {
  const queryClient = useQueryClient();
  const { user: sessionUser } = usePermissions();
  const tenantId = sessionUser?.tenantId ?? null;
  const branchId = null;
  const userId = sessionUser?.id ?? null;
  const postureQueryKey = useMemo(
    () => TRAINER_ACCOUNT_SECURITY_QUERY_KEYS.posture({ tenantId, branchId, userId }),
    [branchId, tenantId, userId],
  );

  const passwordMutation = useMutation({
    mutationFn: ({ values, idempotencyKey }: TrainerAccountSecurityPasswordMutationVariables) =>
      TrainerAccountSecurityApi.updatePassword(
        { currentPassword: values.currentPassword, newPassword: values.newPassword },
        idempotencyKey,
      ),
    onSuccess: (response) => {
      if (response.success) {
        void queryClient.invalidateQueries({ queryKey: postureQueryKey });
      }
    },
  });
  return {
    updatePassword: useCallback(
      (variables: TrainerAccountSecurityPasswordMutationVariables) => passwordMutation.mutateAsync(variables),
      [passwordMutation],
    ),
    updatePasswordPending: passwordMutation.isPending,
  };
}
