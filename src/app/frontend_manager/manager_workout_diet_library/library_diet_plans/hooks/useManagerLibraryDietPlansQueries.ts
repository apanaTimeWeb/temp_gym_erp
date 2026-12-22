// DATA FLOW: Feature API/Query or module UI state → custom hook → owning feature component
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';
import { ManagerLibraryDietPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/api/manager_library_diet_plans.api';
import {
  isSameLibraryDietPlansScope,
  ManagerLibraryDietPlansQueryKeys,
} from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/api/manager_library_diet_plans.query_keys';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/utils/ManagerLibraryDietPlansLocalDomainError';
import type { ManagerLibraryDietPlansListParams } from '@/app/frontend_manager/manager_workout_diet_library/library_diet_plans/api/manager_library_diet_plans.api';

function useLibraryQueryScope() {
  const { user } = usePermissions();
  const tenantId = user?.activeTenantId ?? user?.tenantId ?? null;
  const userId = user?.id ?? null;
  return useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
}

/**
 * @description Loads tenant/branch/user-scoped diet plans through TanStack Query v5 with guarded placeholderData.
 * @dependencies Uses ManagerLibraryDietPlansApi, ManagerLibraryDietPlansQueryKeys, and usePermissions.
 * @edge-case Prevents stale placeholder data from leaking across session or tenant switches.
 */
export function useManagerLibraryDietPlansQuery(params: ManagerLibraryDietPlansListParams) {
  const scope = useLibraryQueryScope();
  return useQuery({
    queryKey: ManagerLibraryDietPlansQueryKeys.dietPlans(params, scope),
    queryFn: async () => {
      const res = await ManagerLibraryDietPlansApi.fetchDietPlans(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message);
      return res;
    },
    placeholderData: (previousData, previousQuery) =>
      isSameLibraryDietPlansScope(previousQuery?.queryKey, scope) ? previousData : undefined,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}

/**
 * @description Loads library exercise records through the module API and canonical query-key registry.
 * @dependencies Uses ManagerLibraryDietPlansApi, ManagerLibraryDietPlansQueryKeys, and usePermissions.
 * @edge-case Preserves empty result sets, request failures, and tenant-scoped cache identity.
 */
export function useManagerLibraryDietPlansExercisesQuery(params: ManagerLibraryDietPlansListParams) {
  const scope = useLibraryQueryScope();
  return useQuery({
    queryKey: ManagerLibraryDietPlansQueryKeys.exercises(params, scope),
    queryFn: async () => {
      const res = await ManagerLibraryDietPlansApi.fetchExercises(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message);
      return res;
    },
    placeholderData: (previousData, previousQuery) =>
      isSameLibraryDietPlansScope(previousQuery?.queryKey, scope) ? previousData : undefined,
    staleTime: 60_000,
    gcTime: 300_000,
  });
}
