// RESPONSIBILITY: Owns strict TypeScript types for trainer workout plans rows, domain models, wire payloads, and envelopes (Rules 3, 59, 62).
// FLOW: Repository rows -> Domain -> Mapper -> Wire DTOs / ApiSuccess envelopes.

import type {
  TRAINER_WORKOUT_PLAN_DB_LEVELS,
  TRAINER_WORKOUT_PLAN_SORT_DIRECTIONS,
  TRAINER_WORKOUT_PLAN_SORT_FIELDS,
  TRAINER_WORKOUT_PLAN_WIRE_LEVELS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export type TrainerWorkoutPlanDbLevel = (typeof TRAINER_WORKOUT_PLAN_DB_LEVELS)[number];
export type TrainerWorkoutPlanWireLevel = (typeof TRAINER_WORKOUT_PLAN_WIRE_LEVELS)[number];
export type TrainerWorkoutPlanSortField = (typeof TRAINER_WORKOUT_PLAN_SORT_FIELDS)[number];
export type TrainerWorkoutPlanSortDirection = (typeof TRAINER_WORKOUT_PLAN_SORT_DIRECTIONS)[number];

/** Exercise item stored inside TENANT_DB.workout_plans.plan_json.workoutExercises. */
export interface TrainerWorkoutPlanExerciseItem {
  exerciseId?: string;
  name: string;
  sets: number;
  reps: string;
  weight: string;
  restTime: string;
  day?: string;
  sortOrder: number;
}

/** Structured metadata preserved inside TENANT_DB.workout_plans.plan_json. */
export interface TrainerWorkoutPlanJsonMeta {
  levelLabel?: TrainerWorkoutPlanWireLevel;
  focus?: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
  instructions?: string;
  assignedMemberId?: string;
  workoutExercises?: TrainerWorkoutPlanExerciseItem[];
}

/** Raw SQL row shape returned from TENANT_DB.workout_plans. */
export interface RawTrainerWorkoutPlanRow {
  id: string;
  title: string;
  goal: string | null;
  level: string;
  days_count: number;
  exercises_count: number;
  duration: string;
  tags: unknown;
  is_active: boolean;
  plan_json: unknown;
  created_at: Date | string;
  updated_at: Date | string;
}

/** Raw SQL row returned from assigned trainer staff lookup. */
export interface RawTrainerStaffRow {
  id: string;
  full_name: string;
  primary_branch_id: string | null;
}

/** Raw SQL row returned from trainer-assigned members lookup. */
export interface RawTrainerAssignedMemberRow {
  id: string;
  full_name: string;
}

/** Pure domain model decoupled from TypeORM and HTTP transport. */
export interface TrainerWorkoutPlanDomain {
  id: string;
  title: string;
  levelDb: TrainerWorkoutPlanDbLevel;
  levelWire: TrainerWorkoutPlanWireLevel;
  daysCount: number;
  exercisesCount: number;
  focus: string;
  duration: string;
  tags: string[];
  goal: string | null;
  startDate: string | null;
  endDate: string | null;
  instructions: string | null;
  assignedMemberId: string | null;
  workoutExercises: TrainerWorkoutPlanExerciseItem[];
  isActive: boolean;
}

/** Wire payload matching FE TrainerWorkoutWorkoutSchema 1:1. */
export interface TrainerWorkoutPlanWireData {
  id: string;
  name: string;
  level: TrainerWorkoutPlanWireLevel;
  days: number;
  exercises: number;
  focus: string;
  duration: string;
  tags: string[];
  goal?: string;
  startDate?: string;
  endDate?: string;
  instructions?: string;
  assignedMemberId?: string;
  workoutExercises?: TrainerWorkoutPlanExerciseItem[];
  isActive: boolean;
}

/** Wire collection payload matching FE TrainerWorkoutCollectionSchema 1:1. */
export interface TrainerWorkoutPlanListWireData {
  workouts: TrainerWorkoutPlanWireData[];
  total: number;
  page: number;
  limit: number;
  sortBy: TrainerWorkoutPlanSortField;
  sortDirection: TrainerWorkoutPlanSortDirection;
}

/** Assigned member wire item matching FE TrainerWorkoutAssignedMemberSchema 1:1. */
export interface TrainerWorkoutAssignedMemberWireData {
  id: string;
  name: string;
}

/** Batch assign response payload matching FE TrainerWorkoutAssignResultSchema 1:1. */
export interface TrainerWorkoutAssignResultWireData {
  workoutPlanId: string;
  assignedMemberIds: string[];
}

/** Normalized filter parameters passed to read repository. */
export interface TrainerWorkoutPlanFilterParams {
  gymId: string;
  branchId: string | null;
  search: string;
  category: string;
  page: number;
  limit: number;
  sortBy: TrainerWorkoutPlanSortField;
  sortDirection: TrainerWorkoutPlanSortDirection;
}

/** Normalized insert parameters passed to write repository. */
export interface TrainerWorkoutPlanInsertParams {
  gymId: string;
  branchId: string | null;
  actorUserId: string;
  title: string;
  goalColumn: string | null;
  level: TrainerWorkoutPlanDbLevel;
  daysCount: number;
  exercisesCount: number;
  duration: string;
  tags: string[];
  planJson: TrainerWorkoutPlanJsonMeta;
}

/** Normalized update parameters passed to write repository. */
export interface TrainerWorkoutPlanUpdateParams {
  gymId: string;
  id: string;
  actorUserId: string;
  title: string;
  goalColumn: string | null;
  level: TrainerWorkoutPlanDbLevel;
  daysCount: number;
  exercisesCount: number;
  duration: string;
  tags: string[];
  planJson: TrainerWorkoutPlanJsonMeta;
}

/** Paginated response handed to ResponseInterceptor. */
export interface TrainerWorkoutPlanPaginatedResult {
  message: string;
  data: TrainerWorkoutPlanListWireData;
  meta: PaginationMeta;
}

/** Simple envelope payload handed to ResponseInterceptor. */
export interface TrainerWorkoutPlanSimpleResult<T> {
  message: string;
  data: T;
}

/** Idempotent command envelope matching canonical ApiSuccess<T>. */
export interface TrainerWorkoutPlanCommandEnvelope<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Service return value carrying HTTP status and replay state. */
export interface TrainerWorkoutPlanCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: TrainerWorkoutPlanCommandEnvelope<T>;
}
