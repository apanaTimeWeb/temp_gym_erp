// RESPONSIBILITY: Declares internal SQL rows, filter criteria, wire DTOs, and command envelopes (Rules 4, 28, 70, 82).
// FLOW: Repositories -> raw rows -> Mapper/Domain -> Wire responses.

import type {
  TRAINER_EXERCISE_DIFFICULTIES,
  TRAINER_EXERCISE_SORT_DIRECTIONS,
  TRAINER_EXERCISE_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { HttpStatus } from '@nestjs/common';

export type TrainerExerciseDifficultyDb = (typeof TRAINER_EXERCISE_DIFFICULTIES)[number];
export type TrainerExerciseSortField = (typeof TRAINER_EXERCISE_SORT_FIELDS)[number];
export type TrainerExerciseSortDirection = (typeof TRAINER_EXERCISE_SORT_DIRECTIONS)[number];

/** Raw SQL row selected strictly from TENANT_DB.exercises. */
export interface RawTrainerExerciseRow {
  id: string;
  name: string;
  muscle_group: string;
  muscle_groups: string[] | null;
  equipment: string | null;
  difficulty: string;
  category: string | null;
  instructions: string | null;
  deleted_at: Date | string | null;
}

/** Validated repository filter criteria for exercise list query. */
export interface TrainerExerciseFilterParams {
  gymId: string;
  search: string;
  category: string;
  page: number;
  limit: number;
  sortBy: TrainerExerciseSortField;
  sortDirection: TrainerExerciseSortDirection;
}

/** Wire exercise object matching FE TrainerWorkoutExerciseSchema 1:1. */
export interface TrainerExerciseWireData {
  id: string;
  name: string;
  category?: string;
  muscleGroup: string[];
  equipment?: string;
  difficulty: string;
  instructions?: string;
  isActive: boolean;
}

/** Wire list object matching FE ExerciseCollectionSchema. */
export interface TrainerExerciseListWireData {
  exercises: TrainerExerciseWireData[];
  total: number;
  page: number;
  limit: number;
  sortBy: TrainerExerciseSortField;
  sortDirection: TrainerExerciseSortDirection;
}

/** Paginated controller return consumed by ResponseInterceptor. */
export interface TrainerExercisePaginatedResult {
  message: string;
  data: TrainerExerciseListWireData;
  meta: PaginationMeta;
}

/** Canonical command envelope (Rule 28). */
export interface TrainerExerciseCommandEnvelope<TData> {
  success: true;
  message: string;
  data: TData;
  requestId: string;
}

/** Command result carrying HTTP status and replay flag (Rule 103). */
export interface TrainerExerciseCommandResult<TData> {
  replayed: boolean;
  statusCode: HttpStatus;
  body: TrainerExerciseCommandEnvelope<TData>;
}
