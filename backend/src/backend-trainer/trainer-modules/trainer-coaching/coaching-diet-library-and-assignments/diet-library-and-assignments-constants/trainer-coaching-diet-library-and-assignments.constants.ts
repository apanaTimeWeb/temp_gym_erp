// RESPONSIBILITY: Centralizes immutable constants, bounds, allowlists, events, and error codes for trainer diet library (Rules 5, 50, 64, 92, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Accepted sort columns preventing SQL interpolation (Rule 92). */
export const TRAINER_DIET_SORT_FIELDS = ['name', 'calories', 'protein'] as const;

/** Sort direction allowlist. */
export const TRAINER_DIET_SORT_DIRECTIONS = ['asc', 'desc'] as const;

/** Endpoint keys stored in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_DIET_ENDPOINTS = {
  CREATE: 'POST:/api/v1/trainer/trainer_library/diet-plans',
  UPDATE: (id: string): string => `PATCH:/api/v1/trainer/trainer_library/diet-plans/${id}`,
  REQUEST_DELETION: (id: string): string => `POST:/api/v1/trainer/trainer_library/diet-plans/${id}/request-deletion`,
  ASSIGN_MEMBER: (memberId: string): string => `PATCH:/api/v1/trainer/trainer_library/assigned-members/${memberId}/diet`,
} as const;

/** Local domain event names mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_DIET_EVENTS = {
  CREATED: 'TRAINER_DIET_PLANS.DIET.CREATED',
  UPDATED: 'TRAINER_DIET_PLANS.DIET.UPDATED',
  DELETION_REQUESTED: 'TRAINER_DIET_PLANS.DIET.DELETION_REQUESTED',
  ASSIGNED: 'TRAINER_DIET_PLANS.DIET.ASSIGNED',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_DIET_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_DIET_PLANS.AUTH.REQUIRED',
  STAFF_PROFILE_MISSING: 'TRAINER_DIET_PLANS.AUTH.STAFF_PROFILE_MISSING',
  NOT_FOUND: 'TRAINER_DIET_PLANS.ITEM.NOT_FOUND',
  DUPLICATE_TITLE: 'TRAINER_DIET_PLANS.ITEM.DUPLICATE_TITLE',
  PLAN_INACTIVE: 'TRAINER_DIET_PLANS.ITEM.INACTIVE',
  ALREADY_DELETION_REQUESTED: 'TRAINER_DIET_PLANS.ITEM.DELETION_ALREADY_REQUESTED',
  MEMBER_NOT_ASSIGNED: 'TRAINER_DIET_PLANS.ASSIGN.MEMBER_NOT_ASSIGNED',
  EMPTY_UPDATE: 'TRAINER_DIET_PLANS.PAYLOAD.EMPTY_UPDATE',
} as const;

/** Field length and pagination bounds aligned with PG diet_plans columns & FE Zod (Rule 3). */
export const TRAINER_DIET_BOUNDS = {
  NAME_MIN: 2,
  NAME_MAX: 140,
  GOAL_MIN: 2,
  GOAL_MAX: 60,
  DESCRIPTION_MAX: 300,
  DELETION_REASON_MAX: 500,
  CALORIES_MIN: 1,
  MACRO_MIN: 0,
  MACRO_MAX: 1000000,
  MAX_MEALS: 30,
  MEAL_TEXT_MAX: 200,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 120,
} as const;

/** Safe English fallback messages mirrored in EN locale JSON (Rule 107). */
export const TRAINER_DIET_MESSAGES = {
  LIST_LOADED: 'Diet plans loaded.',
  ASSIGNED_MEMBERS_LOADED: 'Assigned members loaded.',
  CREATED: 'Diet plan created.',
  UPDATED: 'Diet plan updated.',
  DELETION_REQUESTED: 'Deletion request submitted.',
  ASSIGNED: 'Diet plan assigned.',
  UNAUTHENTICATED: 'Authentication is required to manage diet plans.',
  STAFF_PROFILE_MISSING: 'No active trainer staff profile is linked to this account.',
  NOT_FOUND: 'Diet plan not found.',
  DUPLICATE_TITLE: 'An active diet plan with this name already exists.',
  PLAN_INACTIVE: 'Inactive diet plans cannot be assigned to members.',
  ALREADY_DELETION_REQUESTED: 'A deletion request is already pending for this diet plan.',
  MEMBER_NOT_ASSIGNED: 'This member is not assigned to the authenticated trainer.',
  EMPTY_UPDATE: 'At least one field must be provided to update a diet plan.',
} as const;

/** Audit entity names recorded in immutable audit_logs (Rule 30). */
export const TRAINER_DIET_AUDIT_ENTITY = {
  PLAN: 'diet_plans',
  ASSIGNMENT: 'assigned_diet_plans',
} as const;
