// RESPONSIBILITY: Local constants, timezone/language allowlists, events, error codes, and i18n keys for account-profile-overview (Rules 5, 0A.2 #7, 64, 107).
// FLOW: DTO/Exceptions/Services/Repositories -> local constants -> zero sibling imports.

/** Supported profile timezones mirroring frontend TIMEZONE_OPTIONS 1:1. */
export const SUPERADMIN_PROFILE_TIMEZONE_OPTIONS = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'Europe/London',
  'Asia/Dubai',
  'Australia/Sydney',
] as const;

export type SuperadminProfileTimezone = (typeof SUPERADMIN_PROFILE_TIMEZONE_OPTIONS)[number];

/** Active launch locales mirroring frontend LANGUAGE_OPTIONS & Rule 107 1:1. */
export const SUPERADMIN_PROFILE_LANGUAGE_OPTIONS = ['en', 'hi'] as const;

export type SuperadminProfileLanguage = (typeof SUPERADMIN_PROFILE_LANGUAGE_OPTIONS)[number];

/** Local domain event constants aggregated into src/core/event-registry.constants.ts (Rule 0A.2 #7). */
export const SUPERADMIN_ACCOUNT_PROFILE_EVENTS = {
  PROFILE_UPDATED: 'SUPERADMIN.ACCOUNT_PROFILE.UPDATED',
  EXPORT_REQUESTED: 'SUPERADMIN.ACCOUNT_EXPORT.REQUESTED',
} as const;

/** Machine-readable error codes for account-profile-overview (Rule 64). */
export const SUPERADMIN_ACCOUNT_PROFILE_ERROR_CODES = {
  NOT_FOUND: 'SUPERADMIN.PROFILE.NOT_FOUND',
  INVALID_NAME: 'SUPERADMIN.PROFILE.INVALID_NAME',
  INVALID_PHONE: 'SUPERADMIN.PROFILE.INVALID_PHONE',
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
} as const;

/** Translation keys backed by profile-overview-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_ACCOUNT_PROFILE_I18N_KEYS = {
  NOT_FOUND: 'errors.account_profile_overview.notFound',
  INVALID_NAME: 'errors.account_profile_overview.invalidName',
  INVALID_PHONE: 'errors.account_profile_overview.invalidPhone',
  PROFILE_UPDATED: 'messages.account_profile_overview.profileUpdated',
  EXPORT_STARTED: 'messages.account_profile_overview.exportStarted',
} as const;

/** Canonical success messages matching frontend mock/UI contracts. */
export const SUPERADMIN_ACCOUNT_PROFILE_MESSAGES = {
  PROFILE_UPDATED: 'Profile updated',
  EXPORT_STARTED:
    'Export started. You will receive an email with a secure download link within a few minutes.',
} as const;

/** Formatted phone pattern matching frontend personalSchema 1:1. */
export const SUPERADMIN_PROFILE_PHONE_PATTERN = /^[+().\s\-\d]+$/;
