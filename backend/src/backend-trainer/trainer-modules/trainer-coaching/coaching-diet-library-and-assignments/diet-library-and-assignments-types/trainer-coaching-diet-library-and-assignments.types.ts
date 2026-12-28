// RESPONSIBILITY: Strict TypeScript types for trainer diet plans, meals, rows, wire DTOs, and envelopes (Rules 3, 59, 62).
// FLOW: Repository rows -> Domain -> Mapper -> Wire DTOs / ApiSuccess envelopes.

import type {
  TRAINER_DIET_SORT_DIRECTIONS,
  TRAINER_DIET_SORT_FIELDS,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';

export type TrainerDietSortField = (typeof TRAINER_DIET_SORT_FIELDS)[number];
export type TrainerDietSortDirection = (typeof TRAINER_DIET_SORT_DIRECTIONS)[number];

/** Structured meal entry permitted inside TENANT_DB.diet_plans.plan_json.meals. */
export interface TrainerDietMealObject {
  name?: string;
  time?: string;
  items?: string;
  description?: string;
  calories?: number;
  foods?: string[];
}

export type TrainerDietMealEntry = string | TrainerDietMealObject;

/** Raw SQL row shape returned from TENANT_DB.diet_plans. */
export interface RawTrainerDietPlanRow {
  id: string;
  title: string;
  goal: string;
  calories_target: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fats_g: number | null;
  description: string | null;
  is_active: boolean;
  deletion_requested: boolean;
  deletion_reason: string | null;
  plan_json: unknown;
  created_by_name: string | null;
}

/** Raw SQL row for trainer staff lookup. */
export interface RawTrainerDietStaffRow {
  id: string;
  full_name: string;
}

/** Raw SQL row for assigned member lookup with active diet plan ID. */
export interface RawTrainerDietAssignedMemberRow {
  id: string;
  full_name: string;
  assigned_diet_plan_id: string | null;
}

/** Pure domain model decoupled from TypeORM and HTTP transport. */
export interface TrainerDietPlanDomain {
  id: string;
  name: string;
  goal: string;
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fats: number | null;
  description: string | null;
  meals: TrainerDietMealEntry[];
  isActive: boolean;
  deletionRequested: boolean;
  deletionReason: string | null;
  createdBy: string | null;
}

/** Wire payload matching FE TrainerLibraryDietPlanSchema 1:1. */
export interface TrainerDietPlanWireData {
  id: string;
  name: string;
  goal: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fats?: number;
  description?: string;
  meals: TrainerDietMealEntry[];
  isActive: boolean;
  deletionRequested?: boolean;
  deletionReason?: string;
  createdBy?: string;
}

/** Wire collection matching FE TrainerLibraryDietPlansResponseSchema 1:1. */
export interface TrainerDietPlanListWireData {
  dietPlans: TrainerDietPlanWireData[];
  total: number;
}

/** Wire assigned member matching FE TrainerLibraryAssignedMembersResponseSchema 1:1. */
export interface TrainerDietAssignedMemberWireData {
  id: string;
  name: string;
  assignedDietPlanId: string | null;
}

/** Normalized filter params for read repository. */
export interface TrainerDietFilterParams {
  gymId: string;
  branchId: string | null;
  search: string;
  goal: string;
  page: number;
  limit: number;
  sortBy: TrainerDietSortField;
  sortDirection: TrainerDietSortDirection;
}

/** Normalized insert params for write repository. */
export interface TrainerDietInsertParams {
  gymId: string;
  branchId: string | null;
  actorUserId: string;
  actorName: string | null;
  title: string;
  goal: string;
  caloriesTarget: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatsG: number | null;
  description: string | null;
  meals: TrainerDietMealEntry[];
}

/** Normalized update params for write repository. */
export interface TrainerDietUpdateParams {
  gymId: string;
  id: string;
  actorUserId: string;
  title: string;
  goal: string;
  caloriesTarget: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatsG: number | null;
  description: string | null;
  meals: TrainerDietMealEntry[];
}

/** Paginated result consumed by ResponseInterceptor. */
export interface TrainerDietPaginatedResult {
  message: string;
  data: TrainerDietPlanListWireData;
  meta: PaginationMeta;
}

/** Simple envelope payload consumed by ResponseInterceptor. */
export interface TrainerDietSimpleResult<T> {
  message: string;
  data: T;
}

/** Canonical command envelope. */
export interface TrainerDietCommandEnvelope<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

/** Command outcome carrying HTTP status and replay flag. */
export interface TrainerDietCommandOutcome<T> {
  statusCode: number;
  replayed: boolean;
  body: TrainerDietCommandEnvelope<T>;
}
