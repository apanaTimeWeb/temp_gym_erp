// DATA FLOW: User intent → this module mutation hook → module API → query invalidation → consuming module UI.
'use client';

import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';
import type { ApiResponse } from '@/lib/api';
import { ManagerLibraryDietPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/api/manager_library_diet_plans.api';
import { ManagerLibraryDietPlansQueryKeys } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/api/manager_library_diet_plans.query_keys';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/utils/ManagerLibraryDietPlansLocalDomainError';
import type { DietPlan, Exercise } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/types/manager_library_diet_plans.types';

function requireSuccess<T>(response: ApiResponse<T>): Extract<ApiResponse<T>, { success: true }> {
  if (!response.success) {
    throw new ManagerInfrastructureDomainError(response.message);
  }
  return response;
}

/**
 * @description Exposes idempotent CRUD mutations for diet plans and exercises with tenant-scoped cache invalidation.
 * @dependencies Uses ManagerLibraryDietPlansApi, ManagerLibraryDietPlansQueryKeys, and usePermissions.
 * @edge-case Reuses caller-provided idempotencyKey for retries; invalidates only the active tenant/branch/user cache scope.
 */
export function useManagerLibraryDietPlansMutations() {
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantId = user?.activeTenantId ?? user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
  const invalidateScoped = () =>
    queryClient.invalidateQueries({ queryKey: ManagerLibraryDietPlansQueryKeys.scopedAll(scope) });

  const saveDiet = useMutation({
    mutationFn: async (input: { id: string | null; data: Partial<DietPlan>; idempotencyKey: string }) =>
      requireSuccess(
        input.id
          ? await ManagerLibraryDietPlansApi.updateDietPlan(input.id, input.data, input.idempotencyKey)
          : await ManagerLibraryDietPlansApi.createDietPlan(input.data, input.idempotencyKey),
      ),
    onSuccess: invalidateScoped,
  });
  const removeDiet = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      requireSuccess(await ManagerLibraryDietPlansApi.deleteDietPlan(id, idempotencyKey)),
    onSuccess: invalidateScoped,
  });
  const saveExercise = useMutation({
    mutationFn: async (input: { id: string | null; data: Partial<Exercise>; idempotencyKey: string }) =>
      requireSuccess(
        input.id
          ? await ManagerLibraryDietPlansApi.updateExercise(input.id, input.data, input.idempotencyKey)
          : await ManagerLibraryDietPlansApi.createExercise(input.data, input.idempotencyKey),
      ),
    onSuccess: invalidateScoped,
  });
  const removeExercise = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) =>
      requireSuccess(await ManagerLibraryDietPlansApi.deleteExercise(id, idempotencyKey)),
    onSuccess: invalidateScoped,
  });
  return { saveDiet, removeDiet, saveExercise, removeExercise };
}
