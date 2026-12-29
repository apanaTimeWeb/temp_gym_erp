"use client";
// RESPONSIBILITY: Owns Attendance mutation orchestration; presentation files consume command functions and pending/error state only.
// DATA FLOW: UI intent → command function → TanStack mutation → module API → precise query invalidation → UI feedback.
import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';
import { createTrainerAttendanceRecord, checkOutTrainerAttendance, selfCheckInTrainerAttendance } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/api/TrainerOperationsTrainerAttendanceAttendanceApi';
import { TRAINER_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceAttendanceQueryKeys';
import { useTrainerAttendanceQueryScope } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/utils/TrainerOperationsTrainerAttendanceQueryScope';
import type { TrainerAttendanceCreateMutationVariables, TrainerAttendanceSelfMutationVariables } from '@/app/frontend_trainer/trainer_operations/operations_trainer_attendance/types/TrainerOperationsTrainerAttendanceAttendanceMutationTypes';

/** Encapsulates all Attendance write operations with reactive tenant/user-scoped invalidation. */
export function useTrainerAttendanceMutations() {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = useTrainerAttendanceQueryScope();
  const invalidateAttendance = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.recordsAll(scope) });
    void queryClient.invalidateQueries({ queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.stats(scope) });
    void queryClient.invalidateQueries({ queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.myHistoryAll(scope) });
  }, [queryClient, scope]);

  const markAttendanceMutation = useMutation({
    mutationFn: ({ dto, idempotencyKey }: TrainerAttendanceCreateMutationVariables) => createTrainerAttendanceRecord(dto, idempotencyKey),
    onSuccess: invalidateAttendance,
  });
  const selfCheckInMutation = useMutation({
    mutationFn: ({ idempotencyKey }: TrainerAttendanceSelfMutationVariables) => {
      if (!user?.id) throw new Error('Trainer ID not found');
      return selfCheckInTrainerAttendance(String(user.id), idempotencyKey);
    },
    onSuccess: invalidateAttendance,
  });
  const selfCheckOutMutation = useMutation({
    mutationFn: ({ idempotencyKey }: TrainerAttendanceSelfMutationVariables) => {
      if (!user?.id) throw new Error('Trainer ID not found');
      return checkOutTrainerAttendance(String(user.id), new Date().toISOString(), idempotencyKey);
    },
    onSuccess: invalidateAttendance,
  });

  const markAttendance = useCallback((variables: TrainerAttendanceCreateMutationVariables) => markAttendanceMutation.mutateAsync(variables), [markAttendanceMutation]);
  const selfCheckIn = useCallback((variables: TrainerAttendanceSelfMutationVariables) => selfCheckInMutation.mutateAsync(variables), [selfCheckInMutation]);
  const selfCheckOut = useCallback((variables: TrainerAttendanceSelfMutationVariables) => selfCheckOutMutation.mutateAsync(variables), [selfCheckOutMutation]);

  return {
    markAttendance,
    markAttendancePending: markAttendanceMutation.isPending,
    selfCheckIn,
    selfCheckInPending: selfCheckInMutation.isPending,
    selfCheckOut,
    selfCheckOutPending: selfCheckOutMutation.isPending,
  };
}
