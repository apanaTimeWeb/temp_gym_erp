// DATA FLOW: Workout-plan filters → workout catalogue query → plan grid and summary banner.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerWorkoutPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/api/manager_workout_diet_library_workout_plan_management.api';
import {
  isSameWorkoutPlanScope,
  ManagerWorkoutPlansQueryKeys,
} from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/api/manager_workout_diet_library_workout_plan_management.query_keys';
import { ManagerWorkoutPlanManagementDomainError } from '@/app/frontend_manager/manager_workout_diet_library/workout_plan_management/utils/ManagerWorkoutPlanManagementDomainError';

/**
 * @description Fetches workout-plan catalogue records for the supplied filters.
 * @dependencies Uses the workout-plan feature API, query-key registry, and usePermissions.
 * @edge-case Propagates failed API envelopes via ManagerWorkoutPlanManagementDomainError and guards placeholderData by tenant/branch/user scope.
 */
export function useWorkoutPlansQuery(params: Record<string, string>) {
  const { user } = usePermissions();
  const tenantId = user?.activeTenantId ?? user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);

  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.plans(params, scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchWorkouts(params);
      if (!response.success) {
        throw new ManagerWorkoutPlanManagementDomainError(response.message);
      }
      return response.data;
    },
    placeholderData: (previousData, previousQuery) =>
      isSameWorkoutPlanScope(previousQuery?.queryKey, scope) ? previousData : undefined,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}
