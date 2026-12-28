// RESPONSIBILITY: Central constants for manager profile-and-security endpoints, validation bounds, events, and messages (Rules 50, 95, 107).
// FLOW: DTOs, services, repositories, and controllers -> MANAGER_PROFILE_SECURITY_*.

/** Canonical validation bounds aligned with FE form schema and MASTER_DB.users column lengths. */
export const MANAGER_PROFILE_BOUNDS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  PHONE_INPUT_MIN: 7,
  PHONE_INPUT_MAX: 32,
  PHONE_NORMALIZED_MIN: 7,
  PHONE_NORMALIZED_MAX: 20,
  PASSWORD_MIN: 8,
  PASSWORD_CURRENT_MIN: 1,
  PASSWORD_MAX: 128,
} as const;

/** Durable domain event names registered in EVENT_REGISTRY.MANAGER (Rule 50). */
export const MANAGER_PROFILE_EVENTS = {
  PROFILE_UPDATED: 'PROFILE.ACCOUNT.UPDATED',
  PASSWORD_UPDATED: 'PROFILE.PASSWORD.UPDATED',
} as const;

/** Error codes following DOMAIN.ENTITY.REASON convention (Rule 11). */
export const MANAGER_PROFILE_ERROR_CODES = {
  UNAUTHENTICATED: 'PROFILE.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'PROFILE.ACCOUNT.NOT_FOUND',
  INVALID_NAME: 'PROFILE.ACCOUNT.INVALID_NAME',
  INVALID_PHONE: 'PROFILE.ACCOUNT.INVALID_PHONE',
  INVALID_CURRENT_PASSWORD: 'PROFILE.PASSWORD.INVALID_CURRENT',
  PASSWORD_MISMATCH: 'PROFILE.PASSWORD.MISMATCH',
  PASSWORD_UNCHANGED: 'PROFILE.PASSWORD.UNCHANGED',
  QUERY_FAILED: 'PROFILE.QUERY.FAILED',
} as const;

/** Safe public response messages (EN default; paired with locale bundles). */
export const MANAGER_PROFILE_MESSAGES = {
  FETCHED: 'Profile fetched successfully.',
  UPDATED: 'Profile updated successfully.',
  PASSWORD_UPDATED: 'Password updated successfully.',
} as const;

/** Canonical endpoint identifiers recorded in durable idempotency_keys (Rule 103). */
export const MANAGER_PROFILE_ENDPOINTS = {
  UPDATE_PROFILE: 'PATCH /api/v1/manager/profile',
  UPDATE_PASSWORD: 'PATCH /api/v1/manager/profile/password',
} as const;
