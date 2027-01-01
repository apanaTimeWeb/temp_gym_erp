// RESPONSIBILITY: Module-local constants, error codes, i18n keys & bounds for exercise-library (Rules 0H, 5, 107).
export const EXERCISE_AUDIT_ENTITY = 'exercise' as const;

export const EXERCISE_MESSAGES = {
  CREATED: 'Exercise created successfully.',
  UPDATED: 'Exercise updated successfully.',
  DELETED: 'Exercise deleted successfully.',
} as const;

export const EXERCISE_ERROR_CODES = {
  UNAUTHENTICATED: 'WORKOUTS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'WORKOUTS.EXERCISE.INVALID_ID',
  EMPTY_UPDATE: 'WORKOUTS.EXERCISE.EMPTY_UPDATE',
  NOT_FOUND: 'WORKOUTS.EXERCISE.NOT_FOUND',
  DUPLICATE_NAME: 'WORKOUTS.EXERCISE.DUPLICATE_NAME',
  QUERY_FAILED: 'WORKOUTS.EXERCISE.QUERY_FAILED',
  MUTATION_FAILED: 'WORKOUTS.EXERCISE.MUTATION_FAILED',
} as const;

export const EXERCISE_I18N_KEYS = {
  UNAUTHENTICATED: 'exercise_library.errors.unauthenticated',
  INVALID_ID: 'exercise_library.errors.invalid_id',
  EMPTY_UPDATE: 'exercise_library.errors.empty_update',
  NOT_FOUND: 'exercise_library.errors.not_found',
  DUPLICATE_NAME: 'exercise_library.errors.duplicate_name',
  QUERY_FAILED: 'exercise_library.errors.query_failed',
  MUTATION_FAILED: 'exercise_library.errors.mutation_failed',
} as const;

export const EXERCISE_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
} as const;

export const EXERCISE_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_SEARCH_LEN: 120,
  NAME_MIN: 2,
  NAME_MAX: 120,
  MUSCLE_MAX: 64,
  MAX_MUSCLE_ITEMS: 10,
  EQUIPMENT_MAX: 80,
  CATEGORY_MAX: 64,
  INSTRUCTIONS_MAX: 2000,
} as const;

export const EXERCISE_CACHE_CONFIG = {
  NAMESPACE: 'manager:exercise-library',
  LIST_VERSION_KEY: 'list-version',
  TTL_SECONDS: 300,
} as const;
