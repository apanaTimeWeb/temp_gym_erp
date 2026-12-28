// RESPONSIBILITY: Defines section keys, DTO bounds, enums, cache config, error codes, and safe messages for business-settings (Rules 5, 46, 95).
// FLOW: business-settings DTOs, domain, services, repos, and exceptions -> single source of module constants.

/** Namespaced TENANT_DB.tenant_settings keys (zero collision with admin settings keys). */
export const BUSINESS_SETTINGS_SECTION_KEYS = {
  PREFERENCES: 'manager_preferences',
  GYM_PROFILE: 'manager_gym_profile',
  OPERATING_HOURS: 'manager_operating_hours',
  MEMBERSHIP_SETTINGS: 'manager_membership_settings',
  NOTIFICATION_TEMPLATES: 'manager_notification_templates',
} as const;

export const ALL_BUSINESS_SETTINGS_SECTION_KEYS = [
  BUSINESS_SETTINGS_SECTION_KEYS.PREFERENCES,
  BUSINESS_SETTINGS_SECTION_KEYS.GYM_PROFILE,
  BUSINESS_SETTINGS_SECTION_KEYS.OPERATING_HOURS,
  BUSINESS_SETTINGS_SECTION_KEYS.MEMBERSHIP_SETTINGS,
  BUSINESS_SETTINGS_SECTION_KEYS.NOTIFICATION_TEMPLATES,
] as const;

/** Input bounds mirroring frontend manager_business_settings.schemas.ts 1:1. */
export const BUSINESS_SETTINGS_LIMITS = {
  GYM_NAME_MAX: 120,
  ADDRESS_MAX: 240,
  CITY_STATE_MAX: 100,
  PINCODE_MIN: 4,
  PINCODE_MAX: 20,
  PHONE_MIN: 7,
  PHONE_MAX: 32,
  EMAIL_MAX: 254,
  WEBSITE_MAX: 255,
  LOGO_URL_MAX: 500,
  GSTIN_MAX: 32,
  LANGUAGE_MAX: 16,
  TIMEZONE_MAX: 64,
  TEMPLATE_ID_MAX: 64,
  TEMPLATE_SUBJECT_MAX: 160,
  TEMPLATE_BODY_MAX: 2000,
  MEMBERSHIP_DAYS_MAX: 365,
  MAX_OPERATING_DAYS: 7,
  MAX_TEMPLATES: 50,
} as const;

export const BUSINESS_SETTINGS_WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const BUSINESS_SETTINGS_TEMPLATE_TYPES = [
  'renewal_reminder',
  'payment_receipt',
  'welcome_message',
  'expiry_alert',
  'payment_due',
] as const;

export const BUSINESS_SETTINGS_TEMPLATE_CHANNELS = ['whatsapp', 'email', 'both'] as const;

/** Redis cache namespace and TTL settings. */
export const BUSINESS_SETTINGS_CACHE_CONFIG = {
  NAMESPACE: 'manager-business-settings',
  VERSION_KEY: 'settings:ver',
  TTL_SECONDS: 60,
} as const;

/** Reuses canonical registered domain event (Rule 50). */
export const BUSINESS_SETTINGS_EVENT_NAME = 'SETTINGS.TENANT.UPDATED' as const;
export const BUSINESS_SETTINGS_AUDIT_ENTITY = 'tenant_settings' as const;
export const BUSINESS_SETTINGS_DEFAULT_TIMEZONE = 'Asia/Kolkata' as const;
export const BUSINESS_SETTINGS_DEFAULT_LANGUAGE = 'en-US' as const;

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const BUSINESS_SETTINGS_ERROR_CODES = {
  UNAUTHENTICATED: 'SETTINGS.MANAGER.UNAUTHENTICATED',
  INVALID_TIMEZONE: 'SETTINGS.MANAGER.INVALID_TIMEZONE',
  INVALID_URL: 'SETTINGS.MANAGER.INVALID_URL',
  EMPTY_UPDATE: 'SETTINGS.MANAGER.EMPTY_UPDATE',
  QUERY_FAILED: 'SETTINGS.MANAGER.QUERY_FAILED',
  MUTATION_FAILED: 'SETTINGS.MANAGER.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const BUSINESS_SETTINGS_MESSAGES = {
  FETCHED: 'Business settings fetched successfully.',
  UPDATED: 'Business settings updated successfully.',
} as const;
