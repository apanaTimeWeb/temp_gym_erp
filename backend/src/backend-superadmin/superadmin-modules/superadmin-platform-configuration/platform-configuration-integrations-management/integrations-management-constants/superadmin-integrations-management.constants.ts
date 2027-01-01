// RESPONSIBILITY: Local constants, limits, scopes, event names, and error codes for integrations-management (Rules 50, 52, 64, 95).
// FLOW: DTOs / Domain / Exceptions / Repos / Orchestrator -> shared submodule constants.

/** Canonical 3-part durable domain event names emitted by integrations-management (Rule 50). */
export const SUPERADMIN_INTEGRATIONS_EVENTS = Object.freeze({
  API_KEY_CREATED: 'SUPERADMIN.INTEGRATION_KEY.CREATED',
} as const);

/** Canonical 3-part error codes for integrations-management exceptions (Rule 64). */
export const SUPERADMIN_INTEGRATIONS_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'SUPERADMIN.INTEGRATION.UNAUTHENTICATED',
  INVALID_TENANT: 'SUPERADMIN.INTEGRATION.INVALID_TENANT',
  DUPLICATE_KEY: 'SUPERADMIN.INTEGRATION.DUPLICATE_KEY',
  ANCHOR_UNAVAILABLE: 'SUPERADMIN.INTEGRATION.ANCHOR_UNAVAILABLE',
  INVALID_LABEL: 'SUPERADMIN.INTEGRATION.INVALID_LABEL',
} as const);

/** Allowed API key permission scopes matching FE SUPERADMIN_PLATFORM_CONFIGURATION_INTEGRATIONS_KEY_SCOPES. */
export const INTEGRATION_KEY_SCOPES = ['READ', 'WRITE'] as const;
export type IntegrationKeyScope = (typeof INTEGRATION_KEY_SCOPES)[number];

/** Canonical provider key for the host developer API integration record anchoring tenant API keys. */
export const DEVELOPER_API_PROVIDER_KEY = 'developer_api';

/** Explicit redacted sentinel stored in idempotency_keys.response_body (never plaintext secret — Rule 52). */
export const REDACTED_ONE_TIME_SECRET = '[REDACTED_ONE_TIME_SECRET]';

/** Operational query bounds preventing unbounded reads. */
export const INTEGRATIONS_MANAGEMENT_LIMITS = Object.freeze({
  MAX_TENANTS: 500,
  MAX_INTEGRATIONS: 200,
  MAX_WEBHOOKS: 100,
  MAX_KEYS: 500,
  DEFAULT_RATE_LIMIT_LABEL: '100/min',
  MIN_LABEL_LENGTH: 3,
  MAX_LABEL_LENGTH: 100,
} as const);
