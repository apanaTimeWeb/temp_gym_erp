// RESPONSIBILITY: Centralizes immutable bounds, endpoint keys, event names, error codes, and message keys for trainer account-security (Rules 5, 50, 64, 107).
// FLOW: Controllers / DTOs / Services / Repositories / Exceptions -> immutable constants.

/** Canonical endpoint identifiers recorded in MASTER_DB.idempotency_keys (Rule 103). */
export const TRAINER_SECURITY_ENDPOINTS = {
  GET_SECURITY_POSTURE: 'GET:/api/v1/trainer/trainer_profile/security',
  UPDATE_PASSWORD: 'PATCH:/api/v1/trainer/trainer_profile/password',
} as const;

/** Local event name constants mirrored in host src/core/event-registry.constants.ts (Rule 50). */
export const TRAINER_SECURITY_EVENTS = {
  PASSWORD_UPDATED: 'TRAINER_SECURITY.PASSWORD.UPDATED',
} as const;

/** Machine-readable error codes following DOMAIN.ENTITY.REASON (Rule 64). */
export const TRAINER_SECURITY_ERROR_CODES = {
  UNAUTHENTICATED: 'TRAINER_SECURITY.AUTH.REQUIRED',
  ACCOUNT_NOT_FOUND: 'TRAINER_SECURITY.ACCOUNT.NOT_FOUND',
  CURRENT_PASSWORD_INVALID: 'TRAINER_SECURITY.PASSWORD.CURRENT_INVALID',
  PASSWORD_MISMATCH: 'TRAINER_SECURITY.PASSWORD.MISMATCH',
  PASSWORD_UNCHANGED: 'TRAINER_SECURITY.PASSWORD.UNCHANGED',
} as const;

/** Exact password validation bounds matched 1:1 to frontend Zod schema and maxLength={128} (Rule 3). */
export const TRAINER_SECURITY_BOUNDS = {
  CURRENT_PASSWORD_MIN: 1,
  NEW_PASSWORD_MIN: 8,
  PASSWORD_MAX: 128,
} as const;

/** Localized i18n message keys resolved via co-located EN/HI locale bundles (Rule 107). */
export const TRAINER_SECURITY_MESSAGE_KEYS = {
  PASSWORD_UPDATED: 'trainer-account-security-messages.passwordUpdated',
  UNAUTHENTICATED: 'trainer-account-security-errors.unauthenticated',
  ACCOUNT_NOT_FOUND: 'trainer-account-security-errors.accountNotFound',
  CURRENT_PASSWORD_INVALID: 'trainer-account-security-errors.currentPasswordInvalid',
  PASSWORD_MISMATCH: 'trainer-account-security-errors.passwordMismatch',
  PASSWORD_UNCHANGED: 'trainer-account-security-errors.passwordUnchanged',
} as const;

/** Public safe fallback messages (also mirrored in EN locale bundle for deterministic offline tests). */
export const TRAINER_SECURITY_MESSAGES = {
  PASSWORD_UPDATED: 'Password updated.',
  UNAUTHENTICATED: 'Authentication is required to access trainer account security.',
  ACCOUNT_NOT_FOUND: 'Active trainer security account was not found for this workspace.',
  CURRENT_PASSWORD_INVALID: 'Current password is incorrect.',
  PASSWORD_MISMATCH: 'New password and confirmation must match.',
  PASSWORD_UNCHANGED: 'New password must be different from your current password.',
} as const;

/** Internal scrypt KDF configuration matching backend-auth stored hash format (Rules 35, 52). */
export const TRAINER_SECURITY_CRYPTO = {
  ALGORITHM: 'scrypt',
  SALT_BYTES: 16,
  KEY_LENGTH: 64,
} as const;
