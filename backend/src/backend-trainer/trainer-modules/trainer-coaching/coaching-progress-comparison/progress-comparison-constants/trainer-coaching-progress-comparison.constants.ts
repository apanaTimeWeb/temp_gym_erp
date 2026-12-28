// RESPONSIBILITY: Centralizes immutable constants, bounds, and error codes for trainer progress comparison (Rules 5, 64, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Operational bounds for side-by-side comparison snapshots. */
export const TRAINER_COMPARISON_BOUNDS = {
  MIN_MEMBERS: 1,
  MAX_MEMBERS: 10,
  DEFAULT_HEIGHT_CM: 170,
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_COMPARISON_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_COMPARISON.AUTH.REQUIRED',
  STAFF_PROFILE_MISSING: 'TRAINER_COMPARISON.AUTH.STAFF_PROFILE_MISSING',
  MEMBER_NOT_ASSIGNED: 'TRAINER_COMPARISON.MEMBER.NOT_ASSIGNED',
  INVALID_MEMBER_IDS: 'TRAINER_COMPARISON.FIELD.INVALID_MEMBER_IDS',
} as const;

/** Safe English fallback messages mirrored in EN locale JSON (Rule 107). */
export const TRAINER_COMPARISON_MESSAGES = {
  MEMBERS_LOADED: 'Comparison members loaded.',
  SNAPSHOTS_LOADED: 'Comparison snapshots loaded.',
  UNAUTHENTICATED: 'Authentication is required to compare member progress.',
  STAFF_PROFILE_MISSING: 'No active trainer staff profile is linked to this account.',
  MEMBER_NOT_ASSIGNED: 'One or more selected members are not assigned to this trainer.',
  INVALID_MEMBER_IDS: 'Provide between 1 and 10 valid member UUIDs.',
} as const;
