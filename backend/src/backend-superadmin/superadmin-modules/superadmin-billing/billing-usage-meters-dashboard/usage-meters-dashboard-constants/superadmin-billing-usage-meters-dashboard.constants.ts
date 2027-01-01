// RESPONSIBILITY: Centralizes feature-local constants, error codes, metric keys, and bounds for billing-usage-meters-dashboard (Rule 64).
// FLOW: DTOs, Domain, Repository, Mapper, Controller -> constants -> strict contract parity.

/** Machine-readable 3-part DOMAIN.ENTITY.REASON error codes (Rule 64). */
export const SUPERADMIN_USAGE_METERS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'USAGE_METER.AUTH.UNAUTHENTICATED',
  INVALID_DATE_RANGE: 'USAGE_METER.DATE_RANGE.INVALID',
  VALUE_OUT_OF_RANGE: 'USAGE_METER.VALUE.OUT_OF_RANGE',
} as const);

/** Supported FE date range presets matching SUPERADMIN_BILLING_USAGE_METERS_DATE_RANGE_OPTIONS. */
export const USAGE_METER_DATE_RANGES = ['this_week', 'this_month', 'custom'] as const;

/** Authoritative metric_key names persisted in MASTER_DB.platform_usage_meters. */
export const USAGE_METRIC_KEYS = Object.freeze({
  SMS_SENT: 'sms_sent',
  SMS_LIMIT: 'sms_limit',
  WHATSAPP_SENT: 'whatsapp_sent',
  WHATSAPP_LIMIT: 'whatsapp_limit',
  EMAILS_SENT: 'emails_sent',
  EMAIL_LIMIT: 'email_limit',
  API_CALLS: 'api_calls',
  API_CALLS_LIMIT: 'api_calls_limit',
  DB_MB: 'db_mb',
  MEDIA_MB: 'media_mb',
  ACTIVE_MEMBERS: 'active_members',
  TOTAL_MEMBERS: 'total_members',
  STAFF_COUNT: 'staff_count',
} as const);

/** Bounded read ceilings preventing unbounded tenant aggregation scans (Rule 94). */
export const SUPERADMIN_USAGE_METERS_LIMITS = Object.freeze({
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 200,
  MAX_RANGE_DAYS: 366,
  MB_PER_GB: 1024,
} as const);
