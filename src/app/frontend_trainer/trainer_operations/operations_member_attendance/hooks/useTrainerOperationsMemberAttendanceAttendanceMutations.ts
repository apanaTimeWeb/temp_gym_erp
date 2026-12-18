"use client";
// RESPONSIBILITY: Owns Attendance mutation orchestration; presentation files consume command functions and pending/error state only.
// DATA FLOW: UI intent → command function → TanStack mutation → module API → precise query invalidation → UI feedback.
import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getUser } from '@/lib/api';
import {
  createTrainerAttendanceRecord,
  checkOutTrainerAttendance,
  selfCheckInTrainerAttendance,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/api/TrainerOperationsMemberAttendanceAttendanceApi';
import { resolveMemberAttendanceQueryScope } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceQueryScope';
import { TRAINER_ATTENDANCE_QUERY_KEYS } from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/utils/TrainerOperationsMemberAttendanceAttendanceQueryKeys';
import type {
  TrainerAttendanceCheckOutMutationVariables,
  TrainerAttendanceCreateMutationVariables,
  TrainerAttendanceSelfMutationVariables,
} from '@/app/frontend_trainer/trainer_operations/operations_member_attendance/types/TrainerOperationsMemberAttendanceAttendanceMutationTypes';

/** Encapsulates all Attendance write operations with tenant/user-scoped invalidation. */
export function useTrainerAttendanceMutations() {
  const queryClient = useQueryClient();
  const scope = resolveMemberAttendanceQueryScope();
  const invalidateAttendance = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.recordsAll(scope) });
    void queryClient.invalidateQueries({ queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.stats(scope) });
    void queryClient.invalidateQueries({ queryKey: TRAINER_ATTENDANCE_QUERY_KEYS.myHistoryAll(scope) });
  }, [queryClient, scope]);

  const markAttendanceMutation = useMutation({
    mutationFn: ({ dto, idempotencyKey }: TrainerAttendanceCreateMutationVariables) => createTrainerAttendanceRecord(dto, idempotencyKey),
    onSuccess: invalidateAttendance,
  });
  const checkOutRecordMutation = useMutation({
    mutationFn: ({ recordId, checkOutTime, idempotencyKey }: TrainerAttendanceCheckOutMutationVariables) =>
      checkOutTrainerAttendance(recordId, checkOutTime, idempotencyKey),
    onSuccess: invalidateAttendance,
  });
  const selfCheckInMutation = useMutation({
    mutationFn: ({ idempotencyKey }: TrainerAttendanceSelfMutationVariables) => {
      const user = getUser();
      if (!user?.id) throw new Error('Trainer ID not found');
      return selfCheckInTrainerAttendance(String(user.id), idempotencyKey);
    },
    onSuccess: invalidateAttendance,
  });
  const selfCheckOutMutation = useMutation({
    mutationFn: ({ idempotencyKey }: TrainerAttendanceSelfMutationVariables) => {
      const user = getUser();
      if (!user?.id) throw new Error('Trainer ID not found');
      return checkOutTrainerAttendance(String(user.id), new Date().toISOString(), idempotencyKey);
    },
    onSuccess: invalidateAttendance,
  });

  const markAttendance = useCallback((variables: TrainerAttendanceCreateMutationVariables) => markAttendanceMutation.mutateAsync(variables), [markAttendanceMutation]);
  const checkOutRecord = useCallback((variables: TrainerAttendanceCheckOutMutationVariables) => checkOutRecordMutation.mutateAsync(variables), [checkOutRecordMutation]);
  const selfCheckIn = useCallback((variables: TrainerAttendanceSelfMutationVariables) => selfCheckInMutation.mutateAsync(variables), [selfCheckInMutation]);
  const selfCheckOut = useCallback((variables: TrainerAttendanceSelfMutationVariables) => selfCheckOutMutation.mutateAsync(variables), [selfCheckOutMutation]);

  return {
    markAttendance,
    markAttendancePending: markAttendanceMutation.isPending,
    checkOutRecord,
    checkOutRecordPending: checkOutRecordMutation.isPending,
    selfCheckIn,
    selfCheckInPending: selfCheckInMutation.isPending,
    selfCheckOut,
    selfCheckOutPending: selfCheckOutMutation.isPending,
  };
}
