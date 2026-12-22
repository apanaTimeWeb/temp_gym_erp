// DATA FLOW: Workout-plan form/grid actions → workout API → workout-plan query invalidation.
'use client';

import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';
import type { ApiResponse } from '@/lib/api';
import { ManagerWorkoutPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/api/manager_workout_diet_library_workout_plan_management.api';
import { ManagerWorkoutPlansQueryKeys } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/api/manager_workout_diet_library_workout_plan_management.query_keys';
import type { Workout } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/types/manager_workout_diet_library_workout_plan_management.types';
import { ManagerWorkoutPlanManagementDomainError } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/utils/ManagerWorkoutPlanManagementDomainError';

function requireSuccess<T>(response: ApiResponse<T>): Extract<ApiResponse<T>, { success: true }> {
  if (!response.success) {
    throw new ManagerWorkoutPlanManagementDomainError(response.message);
  }
  return response;
}

function useWorkoutScope() {
  const { user } = usePermissions();
  const tenantId = user?.activeTenantId ?? user?.tenantId ?? null;
  const userId = user?.id ?? null;
  return useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
}

/**
 * @description Creates or updates a workout plan according to whether the submitted snapshot contains an existing ID.
 * @dependencies Uses the workout-plan API, feature query-key registry, and usePermissions.
 * @edge-case Strips client metadata before transport, forwards Idempotency-Key, and invalidates scoped cache entries.
 */
export function useSaveWorkoutMutation() {
  const client = useQueryClient();
  const scope = useWorkoutScope();
  return useMutation({
    mutationFn: async ({ id, idempotencyKey, ...payload }: Partial<Workout> & { idempotencyKey: string }) =>
      requireSuccess(
        id
          ? await ManagerWorkoutPlansApi.updateWorkout(id, payload, idempotencyKey)
          : await ManagerWorkoutPlansApi.createWorkout(payload, idempotencyKey),
      ),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ManagerWorkoutPlansQueryKeys.scopedAll(scope) });
    },
  });
}

/**
 * @description Deletes one workout plan and exposes mutateAsync as the deleteWorkout command.
 * @dependencies Uses the workout-plan API, feature query-key registry, and usePermissions.
 * @edge-case Forwards workout ID and Idempotency-Key and invalidates scoped workout-plan cache entries on success.
 */
export function useDeleteWorkoutMutation() {
  const client = useQueryClient();
  const scope = useWorkoutScope();
  const mutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      requireSuccess(await ManagerWorkoutPlansApi.deleteWorkout(id, idempotencyKey)),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ManagerWorkoutPlansQueryKeys.scopedAll(scope) });
    },
  });
  return { ...mutation, deleteWorkout: mutation.mutateAsync };
}
