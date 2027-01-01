// RESPONSIBILITY: Centralizes immutable constants, bounds, allowlists, events, and error codes for trainer exercise management (Rules 5, 50, 64, 92, 95, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Canonical DB difficulty enum values matching exercises_difficulty_enum (Rule 95). */
export const TRAINER_EXERCISE_DIFFICULTIES = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] as const;

/** Accepted sort columns preventing SQL interpolation (Rule 92). */
export const TRAINER_EXERCISE_SORT_FIELDS = ['name', 'category', 'difficulty'] as const;

/** Sort direction allowlist. */
export const TRAINER_EXERCISE_SORT_DIRECTIONS = ['asc', 'desc'] as const;

/** Endpoint keys stored in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_EXERCISE_ENDPOINTS = {
  CREATE: 'POST:/api/v1/trainer/trainer_workout/exercises',
  UPDATE: (id: string): string => `PATCH:/api/v1/trainer/trainer_workout/exercises/${id}`,
  DELETE: (id: string): string => `DELETE:/api/v1/trainer/trainer_workout/exercises/${id}`,
} as const;

/** Local domain event names mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_EXERCISE_EVENTS = {
  CREATED: 'TRAINER_EXERCISES.EXERCISE.CREATED',
  UPDATED: 'TRAINER_EXERCISES.EXERCISE.UPDATED',
  DELETED: 'TRAINER_EXERCISES.EXERCISE.DELETED',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_EXERCISE_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_EXERCISES.AUTH.REQUIRED',
  NOT_FOUND: 'TRAINER_EXERCISES.ITEM.NOT_FOUND',
  DUPLICATE_NAME: 'TRAINER_EXERCISES.ITEM.DUPLICATE_NAME',
  INVALID_DIFFICULTY: 'TRAINER_EXERCISES.FIELD.INVALID_DIFFICULTY',
  INVALID_CONTENT: 'TRAINER_EXERCISES.FIELD.INVALID_CONTENT',
  EMPTY_UPDATE: 'TRAINER_EXERCISES.PAYLOAD.EMPTY_UPDATE',
} as const;

/** Field length and pagination bounds aligned with PG column sizes & FE Zod (Rule 3). */
export const TRAINER_EXERCISE_BOUNDS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  MUSCLE_MIN: 2,
  MUSCLE_MAX: 64,
  CATEGORY_MAX: 64,
  EQUIPMENT_MAX: 80,
  INSTRUCTIONS_MAX: 1000,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MIN_LIMIT: 1,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 120,
} as const;

/** Safe English fallback messages mirrored in EN locale JSON (Rule 107). */
export const TRAINER_EXERCISE_MESSAGES = {
  LIST_LOADED: 'Exercises fetched successfully.',
  CREATED: 'Exercise created.',
  UPDATED: 'Exercise updated.',
  DELETED: 'Exercise deleted.',
  UNAUTHENTICATED: 'Authentication is required to manage exercises.',
  NOT_FOUND: 'Exercise not found.',
  DUPLICATE_NAME: 'An active exercise with this name already exists.',
  INVALID_DIFFICULTY: 'Difficulty must be Beginner, Intermediate, or Advanced.',
  INVALID_CONTENT: 'Exercise name and muscle group must contain valid plain text.',
  EMPTY_UPDATE: 'At least one field must be provided to update an exercise.',
} as const;

/** Audit entity name recorded in immutable audit_logs (Rule 30). */
export const TRAINER_EXERCISE_AUDIT_ENTITY = 'exercises' as const;
