// RESPONSIBILITY: Canonical tenant/branch/user-scoped TanStack Query key registry for Trainer Diet Library.
import type {
  TrainerLibraryQueryParams,
  TrainerLibraryQueryTenantScope,
} from '@/app/frontend_trainer/trainer_coaching/coaching_diet_library_and_assignments/types/TrainerCoachingDietLibraryAndAssignmentsQueryParamsTypes';

const DEFAULT_SCOPE: TrainerLibraryQueryTenantScope = {
  tenantId: 'no-tenant',
  branchId: 'all',
  userId: 'anon',
};

const scopedPrefix = (scope?: TrainerLibraryQueryTenantScope) =>
  ['trainer_library', scope ?? DEFAULT_SCOPE] as const;

export const TRAINER_LIBRARY_QUERY_KEYS = {
  all: ['trainer_library'] as const,
  dietPlansAll: (scope?: TrainerLibraryQueryTenantScope) =>
    [...scopedPrefix(scope), 'diet-plans'] as const,
  dietPlans: (params: TrainerLibraryQueryParams, scope?: TrainerLibraryQueryTenantScope) =>
    [...TRAINER_LIBRARY_QUERY_KEYS.dietPlansAll(scope), params] as const,
  assignedMembers: (scope?: TrainerLibraryQueryTenantScope) =>
    [...scopedPrefix(scope), 'assigned-members'] as const,
} as const;
