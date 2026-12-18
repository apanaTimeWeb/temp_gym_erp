// RESPONSIBILITY: Canonical tenant/user-scoped TanStack Query key registry for Trainer Diet Library.
import type { TrainerLibraryQueryParams } from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsQueryParamsTypes';

export interface TrainerLibraryQueryTenantScope {
  tenantId?: string;
  userId?: string;
}

const scopedPrefix = (scope?: TrainerLibraryQueryTenantScope) =>
  scope ? (['trainer_library', scope] as const) : (['trainer_library'] as const);

export const TRAINER_LIBRARY_QUERY_KEYS = {
  all: ['trainer_library'] as const,
  dietPlansAll: (scope?: TrainerLibraryQueryTenantScope) =>
    [...scopedPrefix(scope), 'diet-plans'] as const,
  dietPlans: (params: TrainerLibraryQueryParams, scope?: TrainerLibraryQueryTenantScope) =>
    [...TRAINER_LIBRARY_QUERY_KEYS.dietPlansAll(scope), params] as const,
  assignedMembers: (scope?: TrainerLibraryQueryTenantScope) =>
    [...scopedPrefix(scope), 'assigned-members'] as const,
} as const;
