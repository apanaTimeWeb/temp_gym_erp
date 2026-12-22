// RESPONSIBILITY: Library query parameter and tenant-scope types for the feature-owned query contract.
import type { TrainerLibraryFilterGoal, TrainerLibrarySortDirection, TrainerLibrarySortField } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsTypes';

export interface TrainerLibraryQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export interface TrainerLibraryQueryParams {
  search?: string;
  goal?: TrainerLibraryFilterGoal;
  page?: number;
  sortBy?: TrainerLibrarySortField;
  sortDirection?: TrainerLibrarySortDirection;
}
