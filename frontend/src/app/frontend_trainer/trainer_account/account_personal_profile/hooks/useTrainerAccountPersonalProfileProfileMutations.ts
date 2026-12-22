"use client";
// DATA FLOW: Profile form intent → useTrainerProfileMutations → module API → query reconciliation → profile UI
// RESPONSIBILITY: Owns Trainer Profile server-state write operations and targeted cache reconciliation.
import { useCallback, useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { TrainerProfileApi } from '@/app/frontend_trainer/trainer_account/account_personal_profile/api/TrainerAccountPersonalProfileProfileApi';
import { TRAINER_PROFILE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_personal_profile/utils/TrainerAccountPersonalProfileProfileQueryKeys';
import type { TrainerProfileSaveMutationVariables } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileMutationTypes';
import type { TrainerProfileData } from '@/app/frontend_trainer/trainer_account/account_personal_profile/types/TrainerAccountPersonalProfileProfileTypes';

/**
 * @description Owns personal-profile mutation commands and tenant-scoped Query cache reconciliation.
 * @dependencies TrainerProfileApi, session scope, and the canonical profile query-key registry.
 * @edge-case Profile updates replace the scoped profile cache entry after success. Password changes are owned by account_security.
 */
export function useTrainerProfileMutations() {
  const queryClient = useQueryClient();
  const sessionUser = getUser() as {
    id?: string;
    tenantId?: string | null;
    branchId?: string | null;
  } | null;
  const tenantId = sessionUser?.tenantId ?? null;
  const branchId = sessionUser?.branchId ?? null;
  const userId = sessionUser?.id ?? null;
  const profileQueryKey = useMemo(
    () => TRAINER_PROFILE_QUERY_KEYS.profile({ tenantId, branchId, userId }),
    [branchId, tenantId, userId],
  );

  const profileMutation = useMutation({
    mutationFn: ({ values, idempotencyKey }: TrainerProfileSaveMutationVariables) =>
      TrainerProfileApi.updateProfile(values, idempotencyKey),
    onSuccess: (response) => {
      if (response.success && response.data) {
        queryClient.setQueryData<TrainerProfileData>(profileQueryKey, response.data);
      }
      void queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
  return {
    updateProfile: useCallback(
      (variables: TrainerProfileSaveMutationVariables) => profileMutation.mutateAsync(variables),
      [profileMutation],
    ),
    updateProfilePending: profileMutation.isPending,
  };
}
