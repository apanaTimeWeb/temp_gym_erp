// RESPONSIBILITY: Declares local constants, error codes, i18n keys, and events for auth-password-reset/password-reset-otp-recovery (Rules 6, 50, 107).
// FLOW: Imported by controller, exceptions, domain helpers, repositories, and orchestrator within this sub-module only.

/** TTLs and lockout ceilings for OTP password reset lifecycle. */
export const AUTH_PASSWORD_RESET_POLICY = {
  OTP_TTL_MS: 10 * 60 * 1000,
  GRANT_TTL_MS: 10 * 60 * 1000,
  MAX_OTP_ATTEMPTS: 5,
  RESET_TOKEN_BYTES: 32,
  OTP_MIN: 100_000,
  OTP_MAX_EXCLUSIVE: 1_000_000,
  SCRYPT_KEY_LENGTH: 64,
  SCRYPT_SALT_BYTES: 16,
} as const;

/** Local domain event names registered in src/core/event-registry.constants.ts (Rule 50). */
export const AUTH_PASSWORD_RESET_EVENTS = {
  PASSWORD_RESET_COMPLETED: 'AUTH.PASSWORD.RESET_COMPLETED',
} as const;

/** Stable machine-readable DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const AUTH_PASSWORD_RESET_ERROR_CODES = {
  OTP_INVALID: 'AUTH.RESET.OTP_INVALID',
  TOKEN_INVALID: 'AUTH.RESET.TOKEN_INVALID',
} as const;

/** Co-located i18n lookup keys (Rule 107). */
export const AUTH_PASSWORD_RESET_I18N_KEYS = {
  REQUEST_ACCEPTED: 'auth-password-reset.messages.requestAccepted',
  OTP_VERIFIED: 'auth-password-reset.messages.otpVerified',
  RESET_COMPLETED: 'auth-password-reset.messages.resetCompleted',
  OTP_INVALID: 'auth-password-reset.errors.otpInvalid',
  TOKEN_INVALID: 'auth-password-reset.errors.tokenInvalid',
} as const;

/** Safe uniform public response messages (prevent account enumeration). */
export const AUTH_PASSWORD_RESET_MESSAGES = {
  REQUEST_ACCEPTED: 'If the account exists, a 6-digit verification code has been sent.',
  OTP_VERIFIED: 'Verification code confirmed.',
  RESET_COMPLETED: 'Password updated successfully. Please sign in with your new password.',
} as const;
