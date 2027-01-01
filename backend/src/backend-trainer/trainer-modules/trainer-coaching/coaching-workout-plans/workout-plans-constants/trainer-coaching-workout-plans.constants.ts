// RESPONSIBILITY: Centralizes immutable constants, bounds, allowlists, events, and error codes for trainer workout plans (Rules 5, 50, 64, 92, 95, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Canonical DB enum values matching workout_plans_level_enum (Rule 95). */
export const TRAINER_WORKOUT_PLAN_DB_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;

/** Accepted FE wire level labels including UI-only 'All Levels' mapped safely to BEGINNER + plan_json.levelLabel. */
export const TRAINER_WORKOUT_PLAN_WIRE_LEVELS = [
  'Beginner',
  'Intermediate',
  'Advanced',
  'All Levels',
] as const;

/** Accepted sort columns preventing SQL interpolation (Rule 92). */
export const TRAINER_WORKOUT_PLAN_SORT_FIELDS = ['name', 'category', 'difficulty'] as const;

/** Sort direction allowlist. */
export const TRAINER_WORKOUT_PLAN_SORT_DIRECTIONS = ['asc', 'desc'] as const;

/** Endpoint keys stored in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_WORKOUT_PLAN_ENDPOINTS = {
  CREATE: 'POST:/api/v1/trainer/trainer_workout/workouts',
  UPDATE: (id: string): string => `PATCH:/api/v1/trainer/trainer_workout/workouts/${id}`,
  ASSIGN: (id: string): string => `POST:/api/v1/trainer/trainer_workout/workouts/${id}/assign`,
  DELETE: (id: string): string => `DELETE:/api/v1/trainer/trainer_workout/workouts/${id}`,
} as const;

/** Local domain event names mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_WORKOUT_PLAN_EVENTS = {
  CREATED: 'TRAINER_WORKOUT_PLANS.WORKOUT.CREATED',
  UPDATED: 'TRAINER_WORKOUT_PLANS.WORKOUT.UPDATED',
  ASSIGNED: 'TRAINER_WORKOUT_PLANS.WORKOUT.ASSIGNED',
  DELETED: 'TRAINER_WORKOUT_PLANS.WORKOUT.DELETED',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_WORKOUT_PLAN_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_WORKOUT_PLANS.AUTH.REQUIRED',
  STAFF_PROFILE_MISSING: 'TRAINER_WORKOUT_PLANS.AUTH.STAFF_PROFILE_MISSING',
  NOT_FOUND: 'TRAINER_WORKOUT_PLANS.ITEM.NOT_FOUND',
  DUPLICATE_TITLE: 'TRAINER_WORKOUT_PLANS.ITEM.DUPLICATE_TITLE',
  PLAN_INACTIVE: 'TRAINER_WORKOUT_PLANS.ITEM.INACTIVE',
  PLAN_IN_USE: 'TRAINER_WORKOUT_PLANS.ITEM.IN_USE',
  EMPTY_UPDATE: 'TRAINER_WORKOUT_PLANS.PAYLOAD.EMPTY_UPDATE',
  INVALID_LEVEL: 'TRAINER_WORKOUT_PLANS.FIELD.INVALID_LEVEL',
  INVALID_DATE_RANGE: 'TRAINER_WORKOUT_PLANS.FIELD.INVALID_DATE_RANGE',
  EXERCISES_REQUIRED: 'TRAINER_WORKOUT_PLANS.FIELD.EXERCISES_REQUIRED',
  MEMBER_NOT_ASSIGNED: 'TRAINER_WORKOUT_PLANS.ASSIGN.MEMBER_NOT_ASSIGNED',
} as const;

/** Field length and pagination bounds aligned with PG columns & FE Zod (Rule 3). */
export const TRAINER_WORKOUT_PLAN_BOUNDS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  FOCUS_MIN: 2,
  FOCUS_MAX: 120,
  DB_GOAL_MAX: 80,
  DURATION_MIN: 2,
  DURATION_MAX: 40,
  GOAL_TEXT_MAX: 200,
  INSTRUCTIONS_MAX: 1000,
  ASSIGNED_MEMBER_ID_MAX: 120,
  TAGS_STRING_MAX: 200,
  MAX_TAGS_COUNT: 20,
  TAG_ITEM_MAX: 40,
  DAYS_MIN: 1,
  DAYS_MAX: 7,
  EXERCISES_MIN: 0,
  EXERCISES_MAX: 500,
  MAX_ASSIGN_MEMBERS: 100,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MIN_LIMIT: 1,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 120,
  MAX_CATEGORY_LENGTH: 80,
} as const;

/** Safe English fallback messages mirrored in EN locale JSON (Rule 107). */
export const TRAINER_WORKOUT_PLAN_MESSAGES = {
  LIST_LOADED: 'Workouts fetched successfully.',
  ASSIGNED_MEMBERS_LOADED: 'Assigned members fetched successfully.',
  CREATED: 'Workout plan created.',
  UPDATED: 'Workout plan updated.',
  ASSIGNED: 'Workout plan assigned successfully.',
  DELETED: 'Workout plan deleted.',
  UNAUTHENTICATED: 'Authentication is required to manage workout plans.',
  STAFF_PROFILE_MISSING: 'No active trainer staff profile is linked to this account.',
  NOT_FOUND: 'Workout plan not found.',
  DUPLICATE_TITLE: 'An active workout plan with this name already exists.',
  PLAN_INACTIVE: 'Inactive workout plans cannot be assigned to members.',
  PLAN_IN_USE: 'Cannot delete a workout plan actively assigned to members.',
  EMPTY_UPDATE: 'At least one field must be provided to update a workout plan.',
  INVALID_LEVEL: 'Level must be Beginner, Intermediate, Advanced, or All Levels.',
  INVALID_DATE_RANGE: 'Start and end dates must be valid YYYY-MM-DD values with endDate >= startDate.',
  EXERCISES_REQUIRED: 'A workout plan must include at least one exercise.',
  MEMBER_NOT_ASSIGNED: 'One or more selected members are not assigned to this trainer.',
} as const;

/** Audit entity names recorded in immutable audit_logs (Rule 30). */
export const TRAINER_WORKOUT_PLAN_AUDIT_ENTITY = {
  PLAN: 'workout_plans',
  ASSIGNMENT: 'assigned_workout_plans',
} as const;
