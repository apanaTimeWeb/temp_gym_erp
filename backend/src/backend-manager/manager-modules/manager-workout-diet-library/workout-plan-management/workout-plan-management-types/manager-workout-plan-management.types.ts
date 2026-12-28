// RESPONSIBILITY: Local domain and wire types for workout-plan-management (Rules 0H, 82A).
import type { WorkoutPlanLevel } from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-repositories/workout-plan.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface WorkoutExerciseWire {
  readonly name: string;
  readonly sets: number;
  readonly reps: number | string;
}

export interface WorkoutDayWire {
  readonly day: number;
  readonly focus: string;
  readonly isRest: boolean;
  readonly exercises?: WorkoutExerciseWire[];
}

export interface WorkoutWire {
  readonly id: string;
  readonly name: string;
  readonly level: WorkoutPlanLevel;
  readonly days: number | WorkoutDayWire[];
  readonly exercises: number;
  readonly focus: string;
  readonly duration: string;
  readonly tags: string[];
  readonly isActive: boolean;
}

export interface WorkoutDeleteResultWire {
  readonly id: string;
}

export interface WorkoutPlanListFilter {
  readonly gymId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly level?: WorkoutPlanLevel;
}

export interface WorkoutPlanListServiceResult {
  readonly data: {
    readonly workouts: WorkoutWire[];
    readonly total: number;
  };
  readonly meta: PaginationMeta;
}

export interface WorkoutPlanAuditEventInput {
  readonly eventName: string;
  readonly gymId: string;
  readonly branchId: string | null;
  readonly aggregateId: string;
  readonly actorId: string;
  readonly actorRole: string;
  readonly correlationId: string;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown> | null;
  readonly eventPayload: Record<string, unknown>;
}
