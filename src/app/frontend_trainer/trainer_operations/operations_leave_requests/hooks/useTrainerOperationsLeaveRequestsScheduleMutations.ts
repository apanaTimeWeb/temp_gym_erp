"use client";
// RESPONSIBILITY: Owns Trainer Leave Requests write orchestration; UI consumes command functions and pending state only.
// DATA FLOW: Schedule UI intent → command function → TanStack mutation → TrainerScheduleApi → precise schedule cache update.
import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { TrainerScheduleApi } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/api/TrainerOperationsLeaveRequestsScheduleApi';
import { resolveLeaveRequestsQueryScope } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsQueryScope';
import { TRAINER_SCHEDULE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/utils/TrainerOperationsLeaveRequestsScheduleQueryKeys';
import type {
  TrainerScheduleUpdateAvailabilityMutationVariables,
  TrainerScheduleRequestLeaveMutationVariables,
} from '@/app/frontend_trainer/trainer_operations/operations_leave_requests/types/TrainerOperationsLeaveRequestsScheduleMutationTypes';

/** Encapsulates Schedule/Leave mutations so presentation components never access TanStack mutation objects directly. */
export function useTrainerScheduleMutations() {
  const queryClient = useQueryClient();
  const scope = resolveLeaveRequestsQueryScope();
  const invalidateSchedule = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRAINER_SCHEDULE_QUERY_KEYS.schedule(scope) });
  }, [queryClient, scope]);

  const updateAvailabilityMutation = useMutation({
    mutationFn: ({ data, idempotencyKey }: TrainerScheduleUpdateAvailabilityMutationVariables) =>
      TrainerScheduleApi.updateAvailability(data, idempotencyKey),
    onSuccess: invalidateSchedule,
  });
  const requestLeaveMutation = useMutation({
    mutationFn: ({ data, idempotencyKey }: TrainerScheduleRequestLeaveMutationVariables) =>
      TrainerScheduleApi.requestLeave(data, idempotencyKey),
    onSuccess: invalidateSchedule,
  });
  const withdrawLeaveMutation = useMutation({
    mutationFn: ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      TrainerScheduleApi.withdrawLeave(id, idempotencyKey),
    onSuccess: invalidateSchedule,
  });

  return {
    updateAvailability: useCallback(
      (variables: TrainerScheduleUpdateAvailabilityMutationVariables) => updateAvailabilityMutation.mutateAsync(variables),
      [updateAvailabilityMutation],
    ),
    updateAvailabilityPending: updateAvailabilityMutation.isPending,
    requestLeave: useCallback(
      (variables: TrainerScheduleRequestLeaveMutationVariables) => requestLeaveMutation.mutateAsync(variables),
      [requestLeaveMutation],
    ),
    requestLeavePending: requestLeaveMutation.isPending,
    withdrawLeave: useCallback(
      (variables: { id: string; idempotencyKey: string }) => withdrawLeaveMutation.mutateAsync(variables),
      [withdrawLeaveMutation],
    ),
    withdrawLeavePending: withdrawLeaveMutation.isPending,
  };
}
