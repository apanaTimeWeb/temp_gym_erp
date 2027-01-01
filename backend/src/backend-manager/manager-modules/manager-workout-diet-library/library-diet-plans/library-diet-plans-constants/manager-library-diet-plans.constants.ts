// RESPONSIBILITY: Module-local constants, error codes, i18n keys & bounds for library-diet-plans (Rules 0H, 5, 107).
export const DIET_PLAN_AUDIT_ENTITY = 'diet_plan' as const;

export const DIET_PLAN_MESSAGES = {
  CREATED: 'Diet plan created successfully.',
  UPDATED: 'Diet plan updated successfully.',
  DELETED: 'Diet plan deleted successfully.',
} as const;

export const DIET_PLAN_ERROR_CODES = {
  UNAUTHENTICATED: 'LIBRARY.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'LIBRARY.DIET_PLAN.INVALID_ID',
  INVALID_VALUE: 'LIBRARY.DIET_PLAN.INVALID_VALUE',
  EMPTY_UPDATE: 'LIBRARY.DIET_PLAN.EMPTY_UPDATE',
  NOT_FOUND: 'LIBRARY.DIET_PLAN.NOT_FOUND',
  DUPLICATE_TITLE: 'LIBRARY.DIET_PLAN.DUPLICATE_TITLE',
  IN_USE: 'LIBRARY.DIET_PLAN.IN_USE',
  QUERY_FAILED: 'LIBRARY.DIET_PLAN.QUERY_FAILED',
  MUTATION_FAILED: 'LIBRARY.DIET_PLAN.MUTATION_FAILED',
} as const;

export const DIET_PLAN_I18N_KEYS = {
  UNAUTHENTICATED: 'library_diet_plans.errors.unauthenticated',
  INVALID_ID: 'library_diet_plans.errors.invalid_id',
  INVALID_VALUE: 'library_diet_plans.errors.invalid_value',
  EMPTY_UPDATE: 'library_diet_plans.errors.empty_update',
  NOT_FOUND: 'library_diet_plans.errors.not_found',
  DUPLICATE_TITLE: 'library_diet_plans.errors.duplicate_title',
  IN_USE: 'library_diet_plans.errors.in_use',
  QUERY_FAILED: 'library_diet_plans.errors.query_failed',
  MUTATION_FAILED: 'library_diet_plans.errors.mutation_failed',
} as const;

export const DIET_PLAN_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
} as const;

export const DIET_PLAN_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_SEARCH_LEN: 120,
  NAME_MIN: 2,
  NAME_MAX: 120,
  GOAL_MIN: 1,
  GOAL_MAX: 60,
  DESCRIPTION_MAX: 300,
  DELETION_REASON_MAX: 500,
  CALORIES_MIN: 1,
  MACRO_MIN: 0,
  MAX_NUTRIENT_VALUE: 1_000_000,
  MAX_MEALS: 50,
  MEAL_STR_MAX: 500,
  MEAL_TIME_MAX: 60,
  MEAL_NAME_MAX: 120,
  MEAL_CALORIES_MAX: 100_000,
  MEAL_FOODS_MAX: 50,
  MEAL_FOOD_LEN_MAX: 120,
} as const;

export const DIET_PLAN_CACHE_CONFIG = {
  NAMESPACE: 'manager:library-diet-plans',
  LIST_VERSION_KEY: 'list-version',
  TTL_SECONDS: 300,
} as const;
