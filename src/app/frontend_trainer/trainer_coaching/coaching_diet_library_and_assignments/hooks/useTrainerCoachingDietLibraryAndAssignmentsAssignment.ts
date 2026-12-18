"use client";
// DATA FLOW: Selected library item/member -> useTrainerLibraryAssignment -> mutation API -> invalidation -> assignment UI.
// RESPONSIBILITY: Owns Trainer Library assigned-member server state and assignment mutation.
import { useQuery } from '@tanstack/react-query';
import { TrainerLibraryApi } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/api/TrainerCoachingDietLibraryAndAssignmentsApi';
import { TRAINER_LIBRARY_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/config/TrainerCoachingDietLibraryAndAssignmentsQueryKeys';
import { useTrainerLibraryMutations } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/hooks/useTrainerCoachingDietLibraryAndAssignmentsMutations';
import { resolveDietLibraryQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/utils/TrainerCoachingDietLibraryAndAssignmentsQueryScope';

/** Provides assigned-member server data and a view-safe diet-plan assignment command. */
export function useTrainerLibraryAssignment() {
  const scope = resolveDietLibraryQueryScope();
  const membersQuery = useQuery({
    queryKey: TRAINER_LIBRARY_QUERY_KEYS.assignedMembers(scope),
    queryFn: TrainerLibraryApi.fetchAssignedMembers,
  });
  const { assignDietPlan, assignDietPlanPending, assignDietPlanError, assignDietPlanIsError } =
    useTrainerLibraryMutations();

  return {
    members: membersQuery.data ?? [],
    membersQuery,
    isLoadingMembers: membersQuery.isPending,
    assignDietPlan,
    isSaving: assignDietPlanPending,
    error: assignDietPlanError,
    isError: assignDietPlanIsError,
  };
}
