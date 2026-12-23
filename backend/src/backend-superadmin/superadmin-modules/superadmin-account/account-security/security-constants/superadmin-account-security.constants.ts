// RESPONSIBILITY: Local constants, password bounds, events, error codes, and i18n keys for account-security (Rules 5, 0A.2 #7, 52, 64, 107).
// FLOW: DTO/Exceptions/Services/Repositories -> local constants -> zero sibling imports.

/** Password length bounds matching frontend superadmin_account_security.constants.ts 1:1. */
export const SUPERADMIN_SECURITY_PASSWORD_MIN_LENGTH = 8;
export const SUPERADMIN_SECURITY_PASSWORD_MAX_LENGTH = 128;

/** Local domain event constants aggregated into src/core/event-registry.constants.ts (Rule 0A.2 #7). */
export const SUPERADMIN_ACCOUNT_SECURITY_EVENTS = {
  PASSWORD_UPDATED: 'SUPERADMIN.ACCOUNT_PASSWORD.UPDATED',
  TWO_FACTOR_UPDATED: 'SUPERADMIN.ACCOUNT_TWO_FACTOR.UPDATED',
} as const;

/** Machine-readable error codes for account-security (Rule 64). */
export const SUPERADMIN_ACCOUNT_SECURITY_ERROR_CODES = {
  INVALID_PASSWORD: 'SUPERADMIN.SECURITY.INVALID_PASSWORD',
  PASSWORD_UNCHANGED: 'SUPERADMIN.SECURITY.PASSWORD_UNCHANGED',
  PROFILE_NOT_FOUND: 'SUPERADMIN.PROFILE.NOT_FOUND',
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
} as const;

/** Translation keys backed by security-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_ACCOUNT_SECURITY_I18N_KEYS = {
  INVALID_PASSWORD: 'errors.account_security.invalidPassword',
  PASSWORD_UNCHANGED: 'errors.account_security.passwordUnchanged',
  PROFILE_NOT_FOUND: 'errors.account_security.profileNotFound',
  PASSWORD_UPDATED: 'messages.account_security.passwordUpdated',
  TWO_FACTOR_ENABLED: 'messages.account_security.twoFactorEnabled',
  TWO_FACTOR_DISABLED: 'messages.account_security.twoFactorDisabled',
} as const;

/** Canonical success messages matching frontend mock/UI contracts. */
export const SUPERADMIN_ACCOUNT_SECURITY_MESSAGES = {
  PASSWORD_UPDATED: 'Password updated successfully',
  TWO_FACTOR_ENABLED: 'Two-factor authentication enabled',
  TWO_FACTOR_DISABLED: 'Two-factor authentication disabled',
} as const;
