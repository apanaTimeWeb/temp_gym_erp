"use client";
// RESPONSIBILITY: Owns TrainerWorkoutWorkout Library server-state queries; search is debounced and browseable datasets propagate URL filters/sort/pagination to the API.
// DATA FLOW: TrainerWorkoutWorkout URL/filter state → TanStack Query → TrainerWorkoutWorkout API → validated server data → workout UI.
import { useQuery } from '@tanstack/react-query';

import { useTrainerInfrastructureDebounce } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/hooks/TrainerCoachingWorkoutPlansuseTrainerInfrastructureDebounce';
import { TrainerWorkoutApi } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/api/TrainerCoachingWorkoutPlansApi';
import { TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/utils/TrainerCoachingWorkoutPlansTrainerInfrastructureConstants';
import { resolveWorkoutPlansQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/utils/TrainerCoachingWorkoutPlansQueryScope';
import { TRAINER_WORKOUT_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/config/TrainerCoachingWorkoutPlansQueryKeys';
import type { TrainerWorkoutSortDirection, TrainerWorkoutSortField } from '@/app/frontend_trainer/trainer_coaching/coaching_workout_plans/types/TrainerCoachingWorkoutPlansSortTypes';

/** Fetches paginated/filtered workout plans scoped to the active trainer session. */
export function useTrainerWorkoutsQuery(
  search: string,
  category: string,
  page: number,
  sortBy: TrainerWorkoutSortField = 'name',
  sortDirection: TrainerWorkoutSortDirection = 'asc',
  enabled = true,
) {
  const debouncedSearch = useTrainerInfrastructureDebounce(search, 300);
  const scope = resolveWorkoutPlansQueryScope();
  return useQuery({
    queryKey: TRAINER_WORKOUT_QUERY_KEYS.plans({ search: debouncedSearch, category, page, sortBy, sortDirection }, scope),
    queryFn: async () => {
      const params: Record<string, string> = { page: page.toString(), limit: String(TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE), sortBy, sortDirection };
      if (debouncedSearch) params.search = debouncedSearch;
      if (category && category !== 'All') params.category = category;
      const res = await TrainerWorkoutApi.fetchWorkouts(params);
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

/** Fetches paginated/filtered workout exercises scoped to the active trainer session. */
export function useTrainerWorkoutExercisesQuery(
  search: string,
  category: string,
  page: number,
  sortBy: TrainerWorkoutSortField = 'name',
  sortDirection: TrainerWorkoutSortDirection = 'asc',
  enabled = true,
) {
  const debouncedSearch = useTrainerInfrastructureDebounce(search, 300);
  const scope = resolveWorkoutPlansQueryScope();
  return useQuery({
    queryKey: TRAINER_WORKOUT_QUERY_KEYS.exercises({ search: debouncedSearch, category, page, sortBy, sortDirection }, scope),
    queryFn: async () => {
      const params: Record<string, string> = { page: page.toString(), limit: String(TRAINER_INFRASTRUCTURE_ITEMS_PER_PAGE), sortBy, sortDirection };
      if (debouncedSearch) params.search = debouncedSearch;
      if (category && category !== 'All') params.category = category;
      const res = await TrainerWorkoutApi.fetchExercises(params);
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

/** Fetches assigned members eligible for workout plan assignment. */
export function useTrainerWorkoutAssignedMembersQuery(enabled = true) {
  const scope = resolveWorkoutPlansQueryScope();
  return useQuery({
    queryKey: TRAINER_WORKOUT_QUERY_KEYS.assignedMembers(scope),
    queryFn: async () => {
      const res = await TrainerWorkoutApi.fetchAssignedMembers();
      return res.data;
    },
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}
