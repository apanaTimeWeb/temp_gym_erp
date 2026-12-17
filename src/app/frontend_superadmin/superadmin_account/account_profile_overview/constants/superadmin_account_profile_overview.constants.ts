// RESPONSIBILITY: Defines static UI option arrays and completion state enums for account_profile_overview.

export const SUPERADMIN_ACCOUNT_PROFILE_DATA_EXPORT_COMPLETION_STATES = ['idle', 'started', 'completed'] as const;

export const TIMEZONE_OPTIONS = [
  'Asia/Kolkata',
  'UTC',
  'America/New_York',
  'Europe/London',
  'Asia/Dubai',
  'Australia/Sydney',
] as const;

export const LANGUAGE_OPTIONS = [
  { value: 'en', labelKey: 'ui.language_english' },
  { value: 'hi', labelKey: 'ui.language_hindi' },
] as const;
