// DATA FLOW: Assignment screen → tenant/branch/user-scoped TanStack Query v5 hooks → read-only UI.
'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerWorkoutPlansApi } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/api/manager_workout_diet_library_assigned_workout_plans.api';
import {
  isSameAssignedPlansScope,
  ManagerWorkoutPlansQueryKeys,
} from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/api/manager_workout_diet_library_assigned_workout_plans.query_keys';
import { ManagerAssignedWorkoutPlansDomainError } from '@/app/frontend_manager/manager_workout_diet_library/assigned_workout_plans/utils/ManagerAssignedWorkoutPlansDomainError';

const WORKOUT_QUERY_STALE_MS = 60_000;
const WORKOUT_QUERY_GC_MS = 300_000;

function useWorkoutQueryScope() {
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  return useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
}

function retainSameScopePlaceholder<T>(
  previousData: T | undefined,
  previousQueryKey: readonly unknown[] | undefined,
  currentScope: { readonly tenantId: string | null; readonly branchId: string | null; readonly userId: string | null },
): T | undefined {
  if (!Array.isArray(previousQueryKey) || previousQueryKey.length < 4) return undefined;
  const prevScope = {
    tenantId: typeof previousQueryKey[1] === 'string' ? previousQueryKey[1] : null,
    branchId: typeof previousQueryKey[2] === 'string' ? previousQueryKey[2] : null,
    userId: typeof previousQueryKey[3] === 'string' ? previousQueryKey[3] : null,
  };
  return isSameAssignedPlansScope(prevScope, currentScope) ? previousData : undefined;
}

/** Loads read-only workout references used by assignment history. */
export function useWorkoutPlansQuery(params: Record<string, string>) {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const scope = useWorkoutQueryScope();
  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.plans(params, scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchWorkouts(params);
      if (!response.success) {
        throw new ManagerAssignedWorkoutPlansDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    placeholderData: (previousData, previousQuery) => retainSameScopePlaceholder(previousData, previousQuery?.queryKey, scope),
    staleTime: WORKOUT_QUERY_STALE_MS,
    gcTime: WORKOUT_QUERY_GC_MS,
  });
}

/** Loads read-only exercise references owned by the assignment leaf. */
export function useExercisesQuery(params: Record<string, string>) {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const scope = useWorkoutQueryScope();
  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.exercises(params, scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchExercises(params);
      if (!response.success) {
        throw new ManagerAssignedWorkoutPlansDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    placeholderData: (previousData, previousQuery) => retainSameScopePlaceholder(previousData, previousQuery?.queryKey, scope),
    staleTime: WORKOUT_QUERY_STALE_MS,
    gcTime: WORKOUT_QUERY_GC_MS,
  });
}

/** Loads assignment rows; resolved API failures enter the query error/retry state. */
export function useWorkoutAssignmentsQuery() {
  const t = useTranslations('MANAGER_WORKOUT_PLANS');
  const scope = useWorkoutQueryScope();
  return useQuery({
    queryKey: ManagerWorkoutPlansQueryKeys.assignments(scope),
    queryFn: async () => {
      const response = await ManagerWorkoutPlansApi.fetchAssignments();
      if (!response.success) {
        throw new ManagerAssignedWorkoutPlansDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response.data;
    },
    staleTime: WORKOUT_QUERY_STALE_MS,
    gcTime: WORKOUT_QUERY_GC_MS,
  });
}
