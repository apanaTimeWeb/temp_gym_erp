// RESPONSIBILITY: Local read-model, wire & service result types for assigned-workout-plans (Rules 0H, 82A).
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface AssignedWorkoutPlanRow {
  readonly id: string;
  readonly member_name: string | null;
  readonly plan_name: string | null;
  readonly start_date: string | Date;
}

export interface AssignedWorkoutPlanWire {
  readonly id: string;
  readonly memberName: string;
  readonly planName: string;
  readonly assignedBy: string;
  readonly startDate: string;
}

export interface AssignedWorkoutPlanListFilter {
  readonly gymId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly activeOnly?: boolean;
}

export interface AssignedWorkoutPlanListServiceResult {
  readonly data: AssignedWorkoutPlanWire[];
  readonly meta: PaginationMeta;
}
