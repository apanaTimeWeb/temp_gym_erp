// RESPONSIBILITY: Query parameter and tenant-scope contracts for Trainer Progress Tracking server-state requests.
import type { TrainerProgressTrackingProgressSortDirection, TrainerProgressTrackingProgressSortField } from '@/app/frontend_trainer/trainer_coaching/coaching_individual_progress/types/TrainerCoachingIndividualProgressProgressTrackingTypes';

export interface TrainerProgressQueryTenantScope {
  tenantId: string;
  branchId: string;
  userId: string;
}

export interface TrainerProgressTrackingEntriesQueryParams {
  memberId: string;
  page: number;
  limit: number;
  sortBy: TrainerProgressTrackingProgressSortField;
  sortDirection: TrainerProgressTrackingProgressSortDirection;
  comparison?: boolean;
}
