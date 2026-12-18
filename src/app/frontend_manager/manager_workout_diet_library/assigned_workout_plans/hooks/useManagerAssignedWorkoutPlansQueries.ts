// DATA FLOW: Assignment screen → assignment records plus workout/exercise reference data.
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerWorkoutPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/api/manager_workout_diet_library_assigned_workout_plans.api';
import { ManagerWorkoutPlansQueryKeys } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/api/manager_workout_diet_library_assigned_workout_plans.query_keys';

function getWorkoutQueryScope() {
  const user = getUser();
  return {
    tenantId: user?.activeTenantId ?? user?.tenantId ?? null,
    userId: user?.id ?? null,
  };
}

/** Loads read-only workout references used by assignment history. */
export function useWorkoutPlansQuery(params: Record<string, string>) {
  const scope = getWorkoutQueryScope();
  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.plans(params, scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchWorkouts(params);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    placeholderData: (previousData) => previousData,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}

/** Loads read-only exercise references owned by the assignment leaf. */
export function useExercisesQuery(params: Record<string, string>) {
  const scope = getWorkoutQueryScope();
  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.exercises(params, scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchExercises(params);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    placeholderData: (previousData) => previousData,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}

/** Loads assignment rows; resolved API failures enter the query error/retry state. */
export function useWorkoutAssignmentsQuery() {
  const scope = getWorkoutQueryScope();
  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.assignments(scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchAssignments();
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message);
      return response.data;
    },
    staleTime: 60_000,
    gcTime: 300_000,
  });
}
