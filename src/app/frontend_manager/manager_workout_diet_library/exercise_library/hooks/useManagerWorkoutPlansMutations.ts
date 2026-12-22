// DATA FLOW: Exercise form/table actions → exercise API → exercise query invalidation.
'use client';

import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerWorkoutPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/api/manager_workout_diet_library_exercise_library.api';
import { ManagerWorkoutPlansQueryKeys } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/api/manager_workout_diet_library_exercise_library.query_keys';
import type { ExerciseSnapshot } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/types/manager_workout_plans_snapshot.types';
import { ManagerExerciseLibraryDomainError } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/utils/ManagerExerciseLibraryDomainError';

function useExerciseLibraryScope() {
  const { user } = usePermissions();
  const tenantId = user?.activeTenantId ?? user?.tenantId ?? null;
  const userId = user?.id ?? null;
  return useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
}

export function useSaveExerciseMutation() {
  const client = useQueryClient();
  const scope = useExerciseLibraryScope();
  return useMutation({
    mutationFn: async (data: Partial<ExerciseSnapshot> & { idempotencyKey: string }) => {
      const { id, idempotencyKey, ...businessDto } = data;
      const response = id
        ? await ManagerWorkoutPlansApi.updateExercise(id, businessDto, idempotencyKey)
        : await ManagerWorkoutPlansApi.createExercise(businessDto, idempotencyKey);
      if (!response.success) throw new ManagerExerciseLibraryDomainError(response.message);
      return response;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ManagerWorkoutPlansQueryKeys.scopedAll(scope) });
    },
  });
}

export function useDeleteExerciseMutation() {
  const client = useQueryClient();
  const scope = useExerciseLibraryScope();
  const mutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerWorkoutPlansApi.deleteExercise(id, idempotencyKey);
      if (!response.success) throw new ManagerExerciseLibraryDomainError(response.message);
      return response;
    },
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ManagerWorkoutPlansQueryKeys.scopedAll(scope) });
    },
  });
  return { ...mutation, deleteExercise: mutation.mutateAsync, isDeleting: mutation.isPending };
}
