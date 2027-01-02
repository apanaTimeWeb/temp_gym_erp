// RESPONSIBILITY: Declares validation bounds, error codes, and step constants for auth_password_reset.
// DATA FLOW: Shared strictly within password_reset_otp_recovery.

export const AUTH_PASSWORD_RESET_STEPS = {
  REQUEST: 'REQUEST',
  VERIFY: 'VERIFY',
  CONFIRM: 'CONFIRM',
  DONE: 'DONE',
} as const;

export const AUTH_PASSWORD_RESET_LIMITS = {
  EMAIL_MAX_LENGTH: 254,
  OTP_LENGTH: 6,
  RESET_TOKEN_MIN_LENGTH: 32,
  RESET_TOKEN_MAX_LENGTH: 128,
  PASSWORD_MIN_LENGTH: 8,
  PASSWORD_MAX_LENGTH: 128,
} as const;

export const AUTH_PASSWORD_RESET_ERROR_CODES = {
  OTP_INVALID: 'AUTH.RESET.OTP_INVALID',
  TOKEN_INVALID: 'AUTH.RESET.TOKEN_INVALID',
  RATE_LIMITED: 'SYSTEM.RATE_LIMIT.EXCEEDED',
  NETWORK_ERROR: 'NETWORK_ERROR',
} as const;
