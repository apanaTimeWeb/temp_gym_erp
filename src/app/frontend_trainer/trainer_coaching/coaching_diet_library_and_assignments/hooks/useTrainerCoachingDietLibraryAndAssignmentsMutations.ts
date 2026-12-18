"use client";
// DATA FLOW: Library UI action -> useTrainerLibraryMutations -> module API -> TanStack Query invalidation -> library UI.
// RESPONSIBILITY: Owns Trainer Diet Library write operations and targeted server-state reconciliation.
import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TrainerLibraryApi } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/api/TrainerCoachingDietLibraryAndAssignmentsApi';
import { TRAINER_LIBRARY_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/TrainerCoachingDietLibraryAndAssignmentsQueryKeys';
import { resolveDietLibraryQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsQueryScope';
import type { TrainerLibraryAssignDietPlanMutationVariables } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsMutationTypes';

/** Exposes typed, idempotent Diet Library write mutations with scoped cache invalidation. */
export function useTrainerLibraryMutations() {
  const queryClient = useQueryClient();
  const scope = resolveDietLibraryQueryScope();

  const invalidateDietPlans = async () => {
    await queryClient.invalidateQueries({ queryKey: TRAINER_LIBRARY_QUERY_KEYS.dietPlansAll(scope) });
  };

  const mutation = useMutation({
    mutationFn: ({ memberId, dietPlanId, idempotencyKey }: TrainerLibraryAssignDietPlanMutationVariables) =>
      TrainerLibraryApi.assignDietPlan(memberId, dietPlanId, idempotencyKey),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: TRAINER_LIBRARY_QUERY_KEYS.assignedMembers(scope) }),
        queryClient.invalidateQueries({ queryKey: TRAINER_LIBRARY_QUERY_KEYS.dietPlansAll(scope) }),
      ]);
    },
  });

  const createMutation = useMutation({
    mutationFn: ({ data, idempotencyKey }: { data: Record<string, unknown>; idempotencyKey: string }) =>
      TrainerLibraryApi.createDietPlan(data, idempotencyKey),
    onSuccess: invalidateDietPlans,
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data, idempotencyKey }: { id: string; data: Record<string, unknown>; idempotencyKey: string }) =>
      TrainerLibraryApi.updateDietPlan(id, data, idempotencyKey),
    onSuccess: invalidateDietPlans,
  });

  const requestDeletionMutation = useMutation({
    mutationFn: ({ id, reason, idempotencyKey }: { id: string; reason: string; idempotencyKey: string }) =>
      TrainerLibraryApi.requestDietPlanDeletion(id, reason, idempotencyKey),
    onSuccess: invalidateDietPlans,
  });

  return {
    assignDietPlan: useCallback((variables: TrainerLibraryAssignDietPlanMutationVariables) => mutation.mutateAsync(variables), [mutation]),
    assignDietPlanPending: mutation.isPending,
    assignDietPlanError: mutation.error,
    assignDietPlanIsError: mutation.isError,
    createDietPlan: useCallback((variables: { data: Record<string, unknown>; idempotencyKey: string }) => createMutation.mutateAsync(variables), [createMutation]),
    createDietPlanPending: createMutation.isPending,
    updateDietPlan: useCallback((variables: { id: string; data: Record<string, unknown>; idempotencyKey: string }) => updateMutation.mutateAsync(variables), [updateMutation]),
    updateDietPlanPending: updateMutation.isPending,
    requestDietPlanDeletion: useCallback((variables: { id: string; reason: string; idempotencyKey: string }) => requestDeletionMutation.mutateAsync(variables), [requestDeletionMutation]),
    requestDietPlanDeletionPending: requestDeletionMutation.isPending,
  };
}
