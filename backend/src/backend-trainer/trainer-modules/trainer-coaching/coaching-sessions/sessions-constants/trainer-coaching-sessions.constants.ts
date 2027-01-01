// RESPONSIBILITY: Centralizes immutable constants, bounds, events, and error codes for trainer coaching sessions (Rules 5, 50, 64, 95, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Canonical DB status enum labels matching coach_sess_status_enum (Rule 95). */
export const TRAINER_SESSION_DB_STATUSES = ['SCHEDULED', 'COMPLETED', 'MISSED', 'CANCELLED'] as const;

/** Accepted FE filter options. */
export const TRAINER_SESSION_FILTERS = ['All', 'PT', 'Group'] as const;

/** Accepted duration wire strings matching FE TrainerSessionsDurationSchema. */
export const TRAINER_SESSION_DURATIONS = ['30m', '45m', '60m', '30 min', '45 min', '60 min'] as const;

/** Accepted recurrence wire options. */
export const TRAINER_SESSION_RECURRENCE_TYPES = ['none', 'weekly', 'biweekly'] as const;

/** Endpoint keys stored in TENANT_DB.idempotency_keys (Rule 103). */
export const TRAINER_SESSION_ENDPOINTS = {
  CREATE: 'POST:/api/v1/trainer/sessions',
  UPDATE: (id: string): string => `PATCH:/api/v1/trainer/trainer_sessions/${id}`,
  CANCEL: (id: string): string => `DELETE:/api/v1/trainer/trainer_sessions/${id}`,
  ATTENDANCE: (id: string): string => `POST:/api/v1/trainer/trainer_sessions/${id}/attendance`,
  ACCEPT_REQUEST: (id: string): string => `POST:/api/v1/trainer/trainer_sessions/booking-requests/${id}/accept`,
  DECLINE_REQUEST: (id: string): string => `POST:/api/v1/trainer/trainer_sessions/booking-requests/${id}/decline`,
} as const;

/** Local domain event names mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_SESSION_EVENTS = {
  CREATED: 'TRAINER_SESSIONS.SESSION.CREATED',
  UPDATED: 'TRAINER_SESSIONS.SESSION.UPDATED',
  CANCELLED: 'TRAINER_SESSIONS.SESSION.CANCELLED',
  COMPLETED: 'TRAINER_SESSIONS.SESSION.COMPLETED',
  NO_SHOW: 'TRAINER_SESSIONS.SESSION.NO_SHOW',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_SESSION_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_SESSIONS.AUTH.REQUIRED',
  STAFF_PROFILE_MISSING: 'TRAINER_SESSIONS.AUTH.STAFF_PROFILE_MISSING',
  NOT_FOUND: 'TRAINER_SESSIONS.ITEM.NOT_FOUND',
  BOOKING_REQUEST_NOT_FOUND: 'TRAINER_SESSIONS.BOOKING_REQUEST.NOT_FOUND',
  SLOT_CONFLICT: 'TRAINER_SESSIONS.SLOT.CONFLICT',
  INVALID_STATE: 'TRAINER_SESSIONS.STATE.INVALID_TRANSITION',
  INVALID_DATETIME: 'TRAINER_SESSIONS.FIELD.INVALID_DATETIME',
  MEMBER_REQUIRED: 'TRAINER_SESSIONS.FIELD.MEMBER_REQUIRED',
  MEMBER_NOT_ASSIGNED: 'TRAINER_SESSIONS.ASSIGN.MEMBER_NOT_ASSIGNED',
} as const;

/** Field length bounds aligned with PG coaching_sessions & FE Zod (Rule 3). */
export const TRAINER_SESSION_BOUNDS = {
  NOTES_MAX: 500,
  LOCATION_MAX: 120,
  ROOM_MAX: 80,
  DEFAULT_DURATION_MINUTES: 60,
} as const;

/** Safe English fallback messages mirrored in EN locale JSON (Rule 107). */
export const TRAINER_SESSION_MESSAGES = {
  LIST_LOADED: 'Sessions loaded.',
  MEMBERS_LOADED: 'Session members loaded.',
  BOOKING_REQUESTS_LOADED: 'Booking requests loaded.',
  CREATED: 'Session created.',
  UPDATED: 'Session updated.',
  CANCELLED: 'Session cancelled successfully.',
  ATTENDANCE_MARKED: 'Attendance marked.',
  NO_SHOW_MARKED: 'Session marked as No Show successfully.',
  UNAUTHENTICATED: 'Authentication is required to manage coaching sessions.',
  STAFF_PROFILE_MISSING: 'No active trainer staff profile is linked to this account.',
  NOT_FOUND: 'Session not found.',
  BOOKING_REQUEST_NOT_FOUND: 'Booking request not found.',
  SLOT_CONFLICT: 'Another active session already overlaps this time slot.',
  INVALID_STATE: 'This session cannot be modified in its current status.',
  INVALID_DATETIME: 'Date must be a valid YYYY-MM-DD and time must be HH:mm or h:mm AM/PM.',
  MEMBER_REQUIRED: 'A valid member UUID is required to schedule a coaching session.',
  MEMBER_NOT_ASSIGNED: 'The selected member is not assigned to this trainer.',
} as const;

/** Audit entity name recorded in immutable audit_logs (Rule 30). */
export const TRAINER_SESSION_AUDIT_ENTITY = 'coaching_sessions' as const;
