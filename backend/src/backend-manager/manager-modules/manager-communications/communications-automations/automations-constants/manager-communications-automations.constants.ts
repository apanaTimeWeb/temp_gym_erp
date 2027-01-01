// RESPONSIBILITY: Defines enums, constants, limits, regex patterns, cache config, error codes, and messages for communications-automations (Rules 5, 46, 89, 95).
// FLOW: automations entities, domain, DTOs, services, repos, and exceptions -> single framework-free source of module constants.

/** Delivery channel enum aligned 1:1 with frontend commChannelSchema (zero ORM imports, Rule 89). */
export enum CommAutomationChannel {
  WHATSAPP = 'whatsapp',
  EMAIL = 'email',
}

/** Supported trigger types aligned 1:1 with frontend commAutomationTypeSchema (zero ORM imports, Rule 89). */
export enum CommAutomationType {
  BIRTHDAY = 'birthday',
  ANNIVERSARY = 'anniversary',
}

/** Input bounds mirroring frontend commAutomationSchema 1:1. */
export const AUTOMATION_LIMITS = {
  MIN_TITLE_LENGTH: 1,
  MAX_TITLE_LENGTH: 120,
  MAX_DESCRIPTION_LENGTH: 500,
  MIN_TEMPLATE_LENGTH: 1,
  MAX_TEMPLATE_LENGTH: 2000,
  DEFAULT_SEND_TIME: '09:00',
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 50,
  MAX_LIMIT: 100,
} as const;

/** Strict allowlist mapping API sortBy keys to SQL column expressions. */
export const AUTOMATION_SORT_COLUMN_MAP: Record<string, string> = {
  triggerEvent: 'a."trigger_event"',
  title: 'a."title"',
  sendTime: 'a."send_time"',
  enabled: 'a."is_enabled"',
  updatedAt: 'a."updated_at"',
};

/** Validation regex patterns. */
export const AUTOMATION_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  SEND_TIME_HHMM: /^([01]\d|2[0-3]):[0-5]\d$/,
} as const;

/** Redis cache namespace & TTL settings. */
export const AUTOMATION_CACHE_CONFIG = {
  NAMESPACE: 'manager-comm-automations',
  LIST_VERSION_KEY: 'list:ver',
  TTL_SECONDS: 60,
} as const;

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const AUTOMATION_AUDIT_ENTITY = 'communication_automation';

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const AUTOMATION_ERROR_CODES = {
  UNAUTHENTICATED: 'COMM.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'COMM.AUTOMATION.INVALID_ID',
  EMPTY_UPDATE: 'COMM.AUTOMATION.EMPTY_UPDATE',
  NOT_FOUND: 'COMM.AUTOMATION.NOT_FOUND',
  TEMPLATE_NOT_FOUND: 'COMM.TEMPLATE.NOT_FOUND',
  DUPLICATE_TRIGGER: 'COMM.AUTOMATION.DUPLICATE_TRIGGER',
  QUERY_FAILED: 'COMM.AUTOMATION.QUERY_FAILED',
  MUTATION_FAILED: 'COMM.AUTOMATION.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const AUTOMATION_MESSAGES = {
  CREATED: 'Automation rule created successfully.',
  UPDATED: 'Automation rule updated successfully.',
  DELETED: 'Automation rule deleted successfully.',
} as const;
