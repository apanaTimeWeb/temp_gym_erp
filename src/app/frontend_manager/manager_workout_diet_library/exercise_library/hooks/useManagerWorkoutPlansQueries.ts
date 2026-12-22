// DATA FLOW: Exercise-library filters → exercise catalogue query → exercise table.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerWorkoutPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/api/manager_workout_diet_library_exercise_library.api';
import {
  isSameExerciseLibraryScope,
  ManagerWorkoutPlansQueryKeys,
} from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/api/manager_workout_diet_library_exercise_library.query_keys';
import { ManagerExerciseLibraryDomainError } from '@/app/frontend_manager/manager_workout_diet_library/exercise_library/utils/ManagerExerciseLibraryDomainError';

/** Fetches the filtered exercise catalogue and promotes API failure envelopes to query errors. */
export function useExercisesQuery(params: Record<string, string>) {
  const { user } = usePermissions();
  const tenantId = user?.activeTenantId ?? user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);

  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.exercises(params, scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchExercises(params);
      if (!response.success) throw new ManagerExerciseLibraryDomainError(response.message);
      return response.data;
    },
    placeholderData: (previousData, previousQuery) =>
      isSameExerciseLibraryScope(previousQuery?.queryKey, scope) ? previousData : undefined,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}
