// RESPONSIBILITY: Centralizes immutable constants, bounds, allowlists, events, and error codes for trainer individual progress (Rules 5, 50, 64, 92, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Accepted sort columns for member progress entries (Rule 92). */
export const TRAINER_PROGRESS_SORT_FIELDS = ['date', 'weight', 'bodyFat', 'bmi'] as const;

/** Sort direction allowlist. */
export const TRAINER_PROGRESS_SORT_DIRECTIONS = ['asc', 'desc'] as const;

/** Endpoint keys stored in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_PROGRESS_ENDPOINTS = {
  CREATE: (memberId: string): string => `POST:/api/v1/trainer/trainer_progress_tracking/${memberId}/entries`,
  UPDATE: (memberId: string, entryId: string): string =>
    `PATCH:/api/v1/trainer/trainer_progress_tracking/${memberId}/entries/${entryId}`,
  DELETE: (memberId: string, entryId: string): string =>
    `DELETE:/api/v1/trainer/trainer_progress_tracking/${memberId}/entries/${entryId}`,
} as const;

/** Local domain event names mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_PROGRESS_EVENTS = {
  CREATED: 'TRAINER_PROGRESS.ENTRY.CREATED',
  UPDATED: 'TRAINER_PROGRESS.ENTRY.UPDATED',
  DELETED: 'TRAINER_PROGRESS.ENTRY.DELETED',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_PROGRESS_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_PROGRESS.AUTH.REQUIRED',
  STAFF_PROFILE_MISSING: 'TRAINER_PROGRESS.AUTH.STAFF_PROFILE_MISSING',
  MEMBER_NOT_ASSIGNED: 'TRAINER_PROGRESS.MEMBER.NOT_ASSIGNED',
  ENTRY_NOT_FOUND: 'TRAINER_PROGRESS.ENTRY.NOT_FOUND',
  INVALID_DATE: 'TRAINER_PROGRESS.FIELD.INVALID_DATE',
} as const;

/** Measurement and pagination bounds aligned with FE Zod & PG CHECK constraints (Rule 3). */
export const TRAINER_PROGRESS_BOUNDS = {
  WEIGHT_KG_MIN: 30,
  WEIGHT_KG_MAX: 300,
  HEIGHT_CM_MIN: 100,
  HEIGHT_CM_MAX: 300,
  BODY_FAT_MIN: 3,
  BODY_FAT_MAX: 60,
  MUSCLE_MASS_MIN: 10,
  MUSCLE_MASS_MAX: 150,
  CIRCUMFERENCE_MIN: 10,
  CIRCUMFERENCE_MAX: 300,
  NOTES_MAX: 1000,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  DEFAULT_HEIGHT_CM: 170,
} as const;

/** Safe English fallback messages mirrored in EN locale JSON (Rule 107). */
export const TRAINER_PROGRESS_MESSAGES = {
  MEMBERS_LOADED: 'Progress members loaded.',
  ENTRIES_LOADED: 'Progress entries loaded.',
  SUMMARY_LOADED: 'Progress summary loaded.',
  CREATED: 'Progress entry created.',
  UPDATED: 'Progress entry updated.',
  DELETED: 'Progress entry deleted.',
  UNAUTHENTICATED: 'Authentication is required to manage member progress.',
  STAFF_PROFILE_MISSING: 'No active trainer staff profile is linked to this account.',
  MEMBER_NOT_ASSIGNED: 'This member is not assigned to the authenticated trainer.',
  ENTRY_NOT_FOUND: 'Progress entry not found.',
  INVALID_DATE: 'Date must be a valid YYYY-MM-DD calendar date.',
} as const;

/** Audit entity name recorded in immutable audit_logs (Rule 30). */
export const TRAINER_PROGRESS_AUDIT_ENTITY = 'member_progress_logs' as const;
