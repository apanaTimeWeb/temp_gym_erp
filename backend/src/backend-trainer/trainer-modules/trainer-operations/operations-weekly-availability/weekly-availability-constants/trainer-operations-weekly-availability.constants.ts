// RESPONSIBILITY: Centralizes immutable constants, weekday maps, events, and error codes for trainer weekly availability (Rules 5, 50, 64, 95, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Canonical weekday display labels matching FE TRAINER_SCHEDULE_DAYS_OF_WEEK (Monday..Sunday). */
export const TRAINER_AVAILABILITY_DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

/** Bidirectional mapping matching PG/JS day_of_week CHECK (0=Sunday .. 6=Saturday). */
export const DAY_NAME_TO_DOW: Readonly<Record<(typeof TRAINER_AVAILABILITY_DAYS)[number], number>> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

export const DOW_TO_DAY_NAME: Readonly<Record<number, (typeof TRAINER_AVAILABILITY_DAYS)[number]>> = {
  0: 'Sunday',
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
};

/** Safe default fallback window honoring CHK_tr_avail_time_range (end_time > start_time). */
export const TRAINER_AVAILABILITY_DEFAULTS = {
  START_TIME: '06:00',
  END_TIME: '18:00',
  OFF_START_TIME: '00:00',
  OFF_END_TIME: '00:01',
} as const;

/** Endpoint key stored in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_AVAILABILITY_ENDPOINTS = {
  UPDATE: 'PATCH:/api/v1/trainer/trainer_schedule/availability',
} as const;

/** Local domain event mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_AVAILABILITY_EVENTS = {
  UPDATED: 'TRAINER_AVAILABILITY.SCHEDULE.UPDATED',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_AVAILABILITY_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_AVAILABILITY.AUTH.REQUIRED',
  STAFF_PROFILE_MISSING: 'TRAINER_AVAILABILITY.AUTH.STAFF_PROFILE_MISSING',
  INVALID_DAYS: 'TRAINER_AVAILABILITY.FIELD.INVALID_DAYS',
  INVALID_TIME_RANGE: 'TRAINER_AVAILABILITY.FIELD.INVALID_TIME_RANGE',
} as const;

/** Safe English fallback messages mirrored in EN locale JSON (Rule 107). */
export const TRAINER_AVAILABILITY_MESSAGES = {
  SCHEDULE_LOADED: 'Schedule fetched successfully.',
  UPDATED: 'Availability updated successfully.',
  UNAUTHENTICATED: 'Authentication is required to manage weekly availability.',
  STAFF_PROFILE_MISSING: 'No active trainer staff profile is linked to this account.',
  INVALID_DAYS: 'Provide exactly 7 unique entries covering Monday through Sunday.',
  INVALID_TIME_RANGE: 'For available days, endTime must be strictly later than startTime.',
} as const;

/** Audit entity name recorded in immutable audit_logs (Rule 30). */
export const TRAINER_AVAILABILITY_AUDIT_ENTITY = 'trainer_availability' as const;
