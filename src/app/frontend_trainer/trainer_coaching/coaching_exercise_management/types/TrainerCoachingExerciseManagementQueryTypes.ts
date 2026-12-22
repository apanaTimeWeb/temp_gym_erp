// RESPONSIBILITY: Canonical query-key parameter and tenant-scope contracts for Exercise Management.
import type { TrainerWorkoutSortDirection, TrainerWorkoutSortField } from '@/app/frontend_trainer/trainer_coaching/coaching_exercise_management/types/TrainerCoachingExerciseManagementSortTypes';

export interface TrainerExerciseQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export interface TrainerWorkoutBrowseQueryParams {
  search: string;
  category: string;
  page: number;
  sortBy: TrainerWorkoutSortField;
  sortDirection: TrainerWorkoutSortDirection;
}
