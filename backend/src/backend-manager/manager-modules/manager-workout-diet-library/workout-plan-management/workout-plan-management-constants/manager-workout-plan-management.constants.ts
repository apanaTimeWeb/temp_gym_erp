// RESPONSIBILITY: Module-local constants, error codes, i18n keys & bounds for workout-plan-management (Rules 0H, 5, 107).
export const WORKOUT_PLAN_AUDIT_ENTITY = 'workout_plan' as const;

export const WORKOUT_PLAN_MESSAGES = {
  CREATED: 'Workout plan created successfully.',
  UPDATED: 'Workout plan updated successfully.',
  DELETED: 'Workout plan deleted successfully.',
} as const;

export const WORKOUT_PLAN_ERROR_CODES = {
  UNAUTHENTICATED: 'WORKOUTS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'WORKOUTS.PLAN.INVALID_ID',
  EMPTY_UPDATE: 'WORKOUTS.PLAN.EMPTY_UPDATE',
  NOT_FOUND: 'WORKOUTS.PLAN.NOT_FOUND',
  DUPLICATE_TITLE: 'WORKOUTS.PLAN.DUPLICATE_TITLE',
  IN_USE: 'WORKOUTS.PLAN.IN_USE',
  QUERY_FAILED: 'WORKOUTS.PLAN.QUERY_FAILED',
  MUTATION_FAILED: 'WORKOUTS.PLAN.MUTATION_FAILED',
} as const;

export const WORKOUT_PLAN_I18N_KEYS = {
  UNAUTHENTICATED: 'workout_plan_management.errors.unauthenticated',
  INVALID_ID: 'workout_plan_management.errors.invalid_id',
  EMPTY_UPDATE: 'workout_plan_management.errors.empty_update',
  NOT_FOUND: 'workout_plan_management.errors.not_found',
  DUPLICATE_TITLE: 'workout_plan_management.errors.duplicate_title',
  IN_USE: 'workout_plan_management.errors.in_use',
  QUERY_FAILED: 'workout_plan_management.errors.query_failed',
  MUTATION_FAILED: 'workout_plan_management.errors.mutation_failed',
} as const;

export const WORKOUT_PLAN_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
} as const;

export const WORKOUT_PLAN_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_SEARCH_LEN: 140,
  NAME_MIN: 2,
  NAME_MAX: 140,
  FOCUS_MIN: 2,
  FOCUS_MAX: 80,
  DURATION_MIN: 2,
  DURATION_MAX: 40,
  DAYS_MIN: 1,
  DAYS_MAX: 365,
  EXERCISES_MIN: 1,
  EXERCISES_MAX: 500,
  MAX_TAGS: 20,
  TAG_MAX_LEN: 40,
  MAX_EXERCISES_PER_DAY: 50,
} as const;

export const WORKOUT_PLAN_CACHE_CONFIG = {
  NAMESPACE: 'manager:workout-plan-management',
  LIST_VERSION_KEY: 'list-version',
  TTL_SECONDS: 300,
} as const;
