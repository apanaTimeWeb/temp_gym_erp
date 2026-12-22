"use client";
// RESPONSIBILITY: Owns Trainer TrainerWorkoutWorkout mutation orchestration; UI consumes feature command functions and pending state only.
// DATA FLOW: TrainerWorkoutWorkout UI intent → command function → TanStack mutation → TrainerWorkoutApi → targeted cache invalidation → feedback.
import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { TrainerWorkoutApi } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/api/TrainerCoachingWorkoutPlansApi';
import { TRAINER_WORKOUT_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/TrainerCoachingWorkoutPlansQueryKeys';
import { resolveWorkoutPlansQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/utils/TrainerCoachingWorkoutPlansQueryScope';
import type {
  TrainerWorkoutAssignMutationVariables,
  TrainerWorkoutCreateMutationVariables,
  TrainerWorkoutUpdateMutationVariables,
  TrainerWorkoutDeleteMutationVariables,
  TrainerWorkoutCreateExerciseMutationVariables,
  TrainerWorkoutUpdateExerciseMutationVariables,
  TrainerWorkoutDeleteExerciseMutationVariables,
} from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansMutationTypes';

/** Encapsulates all Trainer Workout Plans write operations behind feature-local commands. */
export function useTrainerWorkoutMutations() {
  const queryClient = useQueryClient();
  const scope = resolveWorkoutPlansQueryScope();
  const invalidatePlans = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRAINER_WORKOUT_QUERY_KEYS.plansAll(scope) });
  }, [queryClient, scope]);
  const invalidateExercises = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRAINER_WORKOUT_QUERY_KEYS.exercisesAll(scope) });
  }, [queryClient, scope]);

  const createWorkoutMutation = useMutation({
    mutationFn: ({ dto, idempotencyKey }: TrainerWorkoutCreateMutationVariables) => TrainerWorkoutApi.createWorkout(dto, idempotencyKey),
    onSuccess: invalidatePlans,
  });
  const updateWorkoutMutation = useMutation({
    mutationFn: ({ id, dto, idempotencyKey }: TrainerWorkoutUpdateMutationVariables) => TrainerWorkoutApi.updateWorkout(id, dto, idempotencyKey),
    onSuccess: invalidatePlans,
  });
  const assignWorkoutMutation = useMutation({
    mutationFn: ({ id, memberIds, idempotencyKey }: TrainerWorkoutAssignMutationVariables) => TrainerWorkoutApi.assignWorkout(id, memberIds, idempotencyKey),
    onSuccess: () => {
      invalidatePlans();
      void queryClient.invalidateQueries({ queryKey: TRAINER_WORKOUT_QUERY_KEYS.assignedMembers(scope) });
    },
  });
  const deleteWorkoutMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: TrainerWorkoutDeleteMutationVariables) => TrainerWorkoutApi.deleteWorkout(id, idempotencyKey),
    onSuccess: invalidatePlans,
  });
  const createExerciseMutation = useMutation({
    mutationFn: ({ dto, idempotencyKey }: TrainerWorkoutCreateExerciseMutationVariables) => TrainerWorkoutApi.createExercise(dto, idempotencyKey),
    onSuccess: invalidateExercises,
  });
  const updateExerciseMutation = useMutation({
    mutationFn: ({ id, dto, idempotencyKey }: TrainerWorkoutUpdateExerciseMutationVariables) => TrainerWorkoutApi.updateExercise(id, dto, idempotencyKey),
    onSuccess: invalidateExercises,
  });
  const deleteExerciseMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: TrainerWorkoutDeleteExerciseMutationVariables) => TrainerWorkoutApi.deleteExercise(id, idempotencyKey),
    onSuccess: invalidateExercises,
  });

  return {
    createWorkout: useCallback((variables: TrainerWorkoutCreateMutationVariables) => createWorkoutMutation.mutateAsync(variables), [createWorkoutMutation]),
    createWorkoutPending: createWorkoutMutation.isPending,
    updateWorkout: useCallback((variables: TrainerWorkoutUpdateMutationVariables) => updateWorkoutMutation.mutateAsync(variables), [updateWorkoutMutation]),
    updateWorkoutPending: updateWorkoutMutation.isPending,
    assignWorkout: useCallback((variables: TrainerWorkoutAssignMutationVariables) => assignWorkoutMutation.mutateAsync(variables), [assignWorkoutMutation]),
    assignWorkoutPending: assignWorkoutMutation.isPending,
    deleteWorkout: useCallback((variables: TrainerWorkoutDeleteMutationVariables) => deleteWorkoutMutation.mutateAsync(variables), [deleteWorkoutMutation]),
    deleteWorkoutPending: deleteWorkoutMutation.isPending,
    createExercise: useCallback((variables: TrainerWorkoutCreateExerciseMutationVariables) => createExerciseMutation.mutateAsync(variables), [createExerciseMutation]),
    createExercisePending: createExerciseMutation.isPending,
    updateExercise: useCallback((variables: TrainerWorkoutUpdateExerciseMutationVariables) => updateExerciseMutation.mutateAsync(variables), [updateExerciseMutation]),
    updateExercisePending: updateExerciseMutation.isPending,
    deleteExercise: useCallback((variables: TrainerWorkoutDeleteExerciseMutationVariables) => deleteExerciseMutation.mutateAsync(variables), [deleteExerciseMutation]),
    deleteExercisePending: deleteExerciseMutation.isPending,
  };
}
