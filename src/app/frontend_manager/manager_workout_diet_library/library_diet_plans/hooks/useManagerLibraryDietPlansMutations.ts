// DATA FLOW: User intent → this module mutation hook → module API → query invalidation → consuming module UI.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getUser } from '@/lib/api';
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


/** Orchestrates the owning Manager feature behavior while preserving its documented state boundary. */
/**
 * @description Coordinates library feature state and its documented UI/API boundary through useManagerLibraryDietPlansMutations.
 * @dependencies Uses ManagerIdempotency, ManagerLibraryDietPlansApi, useManagerLibraryDietPlansQueries, ManagerLibraryDietPlansTypes.
 * @edge-case reuses the caller-provided idempotency key for the same mutation intent; refreshes affected TanStack Query server state after successful mutations.
 */
/** @description Module-owned custom hook for the owning Manager feature. @dependencies Uses documented module state/API infrastructure only. @edge-case Preserves loading, empty, error, retry, and permission-sensitive behavior defined by the feature contract. */
// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
/**
 * @description useManagerLibraryDietPlansMutations owns the library feature-level flow described by the module contract.
 * @dependencies Uses feature-owned APIs, query keys, schemas, types, constants, stores, and approved global infrastructure only.
 * @edge-case Preserves loading, empty, error, retry, cancellation, permission, and direct-URL behavior documented for this flow.
 */
export function useManagerLibraryDietPlansMutations() {
  const queryClient = useQueryClient();
  const user = getUser();
  const scope = {
    tenantId: user?.activeTenantId ?? user?.tenantId ?? null,
    userId: user?.id ?? null,
  };
  const invalidateScoped = () => queryClient.invalidateQueries({ queryKey: ManagerLibraryDietPlansQueryKeys.scopedAll(scope) });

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
