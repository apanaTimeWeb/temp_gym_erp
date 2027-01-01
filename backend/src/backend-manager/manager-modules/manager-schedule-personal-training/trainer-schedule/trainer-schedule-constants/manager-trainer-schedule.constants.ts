// RESPONSIBILITY: Module-local constants, error codes, i18n keys, weekday maps & cache config for trainer-schedule (Rules 0H, 5, 107).
// FLOW: Shared strictly within manager-schedule-personal-training/trainer-schedule.

export const SHIFT_AUDIT_ENTITY = 'trainer_shift' as const;

export const SHIFT_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export type ShiftDayWire = (typeof SHIFT_DAYS)[number];
export type ShiftStatusWire = 'Active' | 'Off' | 'Leave';

export const SHIFT_STATUS_WIRE_VALUES = ['Active', 'Off', 'Leave'] as const;

/** Safe public message strings. */
export const SHIFT_MESSAGES = {
  CREATED: 'Shift created successfully.',
  UPDATED: 'Shift updated successfully.',
  DELETED: 'Shift deleted successfully.',
} as const;

/** Stable domain error codes matching DOMAIN.ENTITY.REASON taxonomy (Rule 5). */
export const SHIFT_ERROR_CODES = {
  UNAUTHENTICATED: 'SCHEDULE.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'SCHEDULE.SHIFT.INVALID_ID',
  INVALID_TIME_RANGE: 'SCHEDULE.SHIFT.INVALID_TIME_RANGE',
  EMPTY_UPDATE: 'SCHEDULE.SHIFT.EMPTY_UPDATE',
  SELF_SUBSTITUTE: 'SCHEDULE.SHIFT.SELF_SUBSTITUTE',
  NOT_FOUND: 'SCHEDULE.SHIFT.NOT_FOUND',
  TRAINER_NOT_FOUND: 'SCHEDULE.TRAINER.NOT_FOUND',
  SUBSTITUTE_NOT_FOUND: 'SCHEDULE.SUBSTITUTE.NOT_FOUND',
  OVERLAP: 'SCHEDULE.SHIFT.OVERLAP',
  QUERY_FAILED: 'SCHEDULE.SHIFT.QUERY_FAILED',
  MUTATION_FAILED: 'SCHEDULE.SHIFT.MUTATION_FAILED',
} as const;

/** Co-located i18n lookup keys (Rule 107). */
export const SHIFT_I18N_KEYS = {
  UNAUTHENTICATED: 'trainer_schedule.errors.unauthenticated',
  INVALID_ID: 'trainer_schedule.errors.invalid_id',
  INVALID_TIME_RANGE: 'trainer_schedule.errors.invalid_time_range',
  EMPTY_UPDATE: 'trainer_schedule.errors.empty_update',
  SELF_SUBSTITUTE: 'trainer_schedule.errors.self_substitute',
  NOT_FOUND: 'trainer_schedule.errors.not_found',
  TRAINER_NOT_FOUND: 'trainer_schedule.errors.trainer_not_found',
  SUBSTITUTE_NOT_FOUND: 'trainer_schedule.errors.substitute_not_found',
  OVERLAP: 'trainer_schedule.errors.overlap',
  QUERY_FAILED: 'trainer_schedule.errors.query_failed',
  MUTATION_FAILED: 'trainer_schedule.errors.mutation_failed',
} as const;

export const SHIFT_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  TIME_HHMM: /^([01][0-9]|2[0-3]):[0-5][0-9]$/,
} as const;

export const SHIFT_LIMITS = {
  MAX_SEARCH_LEN: 120,
  MAX_NOTES_LEN: 500,
  MAX_LOCATION_LEN: 120,
} as const;

export const SHIFT_CACHE_CONFIG = {
  NAMESPACE: 'manager:trainer-schedule',
  LIST_VERSION_KEY: 'list-version',
  TTL_SECONDS: 300,
} as const;
