// RESPONSIBILITY: Pure TypeScript contracts for exercise-library (Rules 0H, 82A, 95).
import type { ExerciseDifficulty } from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-repositories/exercise.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface ExerciseWire {
  readonly id: string;
  readonly name: string;
  readonly muscleGroup: string[];
  readonly equipment: string;
  readonly difficulty: ExerciseDifficulty;
  readonly category?: string;
  readonly instructions?: string;
}

export interface ExerciseListServiceResult {
  readonly data: { readonly exercises: ExerciseWire[]; readonly total: number };
  readonly meta: PaginationMeta;
}

export interface ExerciseDeleteResultWire {
  readonly id: string;
}

export interface ExerciseListFilter {
  readonly gymId: string;
  readonly page: number;
  readonly limit: number;
  readonly search?: string;
  readonly level?: ExerciseDifficulty;
}

export interface ExerciseAuditEventInput {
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
