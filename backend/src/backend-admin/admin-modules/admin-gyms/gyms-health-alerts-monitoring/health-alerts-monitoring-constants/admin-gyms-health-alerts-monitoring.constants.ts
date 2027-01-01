// RESPONSIBILITY: Centralizes cache config, events, limits, patterns, error codes, and safe messages for gyms-health-alerts-monitoring.
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const HEALTH_ALERTS_AUDIT_ENTITY = 'GYM_HEALTH_ALERT';

export const HEALTH_ALERTS_EVENTS = {
  DISMISSED: EVENT_REGISTRY.ADMIN.GYMS_HEALTH_ALERT_DISMISSED,
} as const;

export const HEALTH_ALERTS_CACHE_CONFIG = {
  NAMESPACE: 'admin_health_alerts',
  TTL_SECONDS: 45,
} as const;

export const HEALTH_ALERTS_PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LENGTH: 100,
} as const;

export const HEALTH_ALERTS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

export const HEALTH_ALERTS_ERROR_CODES = {
  UNAUTHENTICATED: 'HEALTH_ALERTS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'HEALTH_ALERTS.ID.INVALID',
  INVALID_SEVERITY: 'HEALTH_ALERTS.SEVERITY.INVALID',
  NOT_FOUND: 'HEALTH_ALERTS.NOT_FOUND',
  ALREADY_DISMISSED: 'HEALTH_ALERTS.ALREADY_DISMISSED',
  QUERY_FAILED: 'HEALTH_ALERTS.QUERY.FAILED',
  MUTATION_FAILED: 'HEALTH_ALERTS.MUTATION.FAILED',
} as const;

export const HEALTH_ALERTS_MESSAGES = {
  LIST_OK: 'Gym health alerts fetched successfully.',
  SUMMARY_OK: 'Gym health alerts summary fetched successfully.',
  DISMISSED_OK: 'Gym health alert dismissed successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access gym health alerts.',
  ERR_INVALID_ID: 'Alert or branch identifier must be a valid UUID.',
  ERR_INVALID_SEVERITY: 'Severity filter must be ALL, CRITICAL, WARNING, or INFO.',
  ERR_NOT_FOUND: 'Gym health alert was not found.',
  ERR_ALREADY_DISMISSED: 'Gym health alert has already been dismissed.',
  ERR_QUERY_FAILED: 'Unable to load gym health alerts at this time.',
  ERR_MUTATION_FAILED: 'Unable to dismiss gym health alert at this time.',
} as const;
