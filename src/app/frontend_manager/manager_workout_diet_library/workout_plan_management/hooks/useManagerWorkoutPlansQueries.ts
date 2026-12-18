// DATA FLOW: Workout-plan filters → workout catalogue query → plan grid and summary banner.
'use client';
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerWorkoutPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/api/manager_workout_diet_library_workout_plan_management.api';
import { ManagerWorkoutPlansQueryKeys } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/api/manager_workout_diet_library_workout_plan_management.query_keys';
/**
 * @description Fetches workout-plan catalogue records for the supplied filters.
 * @dependencies Uses the workout-plan feature API and query-key registry through TanStack Query.
 * @edge-case Propagates failed API envelopes via ManagerInfrastructureDomainError and scopes cache keys by active tenant/user.
 * @param params Search/filter parameters forwarded to the workout API.
 * @returns The TanStack Query result containing workout-plan response data.
 * @cacheKey ManagerWorkoutPlansQueryKeys.plans(params, scope).
 */
export function useWorkoutPlansQuery(params: Record<string, string>) {
  const user = getUser();
  const scope = {
    tenantId: user?.activeTenantId ?? user?.tenantId ?? null,
    userId: user?.id ?? null,
  };

  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.plans(params, scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchWorkouts(params);
      if (!response.success) {
        throw new ManagerInfrastructureDomainError(response.message);
      }
      return response.data;
    },
    placeholderData: (previousData) => previousData,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}
