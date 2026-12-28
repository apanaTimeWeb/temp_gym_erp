// RESPONSIBILITY: Module-local constants, error codes, i18n keys & bounds for assigned-workout-plans (Rules 0H, 5, 107).
export const ASSIGNED_WORKOUT_PLANS_ERROR_CODES = {
  UNAUTHENTICATED: 'WORKOUTS.AUTH.UNAUTHENTICATED',
  QUERY_FAILED: 'WORKOUTS.ASSIGNMENT.QUERY_FAILED',
} as const;

export const ASSIGNED_WORKOUT_PLANS_I18N_KEYS = {
  UNAUTHENTICATED: 'assigned_workout_plans.errors.unauthenticated',
  QUERY_FAILED: 'assigned_workout_plans.errors.query_failed',
} as const;

export const ASSIGNED_WORKOUT_PLANS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 100,
  MAX_SEARCH_LEN: 120,
} as const;

export const ASSIGNED_WORKOUT_PLANS_FALLBACKS = {
  UNSPECIFIED: 'UNSPECIFIED',
} as const;
