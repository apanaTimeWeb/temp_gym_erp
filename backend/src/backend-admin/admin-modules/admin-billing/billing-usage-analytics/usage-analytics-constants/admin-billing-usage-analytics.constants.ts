// RESPONSIBILITY: Centralizes cache config, events, metric keys, error codes, and safe messages for billing-usage-analytics.
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const USAGE_AUDIT_ENTITY = 'PLATFORM_SAAS_PLAN_UPGRADE_REQUEST';

export const USAGE_EVENTS = {
  UPGRADE_REQUESTED: EVENT_REGISTRY.ADMIN.BILLING_USAGE_UPGRADE_REQUESTED,
} as const;

export const USAGE_CACHE_CONFIG = {
  NAMESPACE: 'admin_usage_analytics',
  TTL_SECONDS: 45,
} as const;

export const USAGE_METRIC_KEYS = {
  SMS_SENT: 'SMS_SENT',
  SMS_LIMIT: 'SMS_LIMIT',
  DATABASE_GB: 'DATABASE_GB',
  MEDIA_GB: 'MEDIA_GB',
  API_CALLS_TODAY: 'API_CALLS_TODAY',
  API_CALLS_LIMIT: 'API_CALLS_LIMIT',
} as const;

export const USAGE_HISTORY_DAYS = 30;

export const USAGE_ERROR_CODES = {
  UNAUTHENTICATED: 'USAGE.AUTH.UNAUTHENTICATED',
  INVALID_TIER: 'USAGE.PLAN_TIER.INVALID',
  NOT_FOUND: 'USAGE.NOT_FOUND',
  PLAN_NOT_FOUND: 'USAGE.PLAN.NOT_FOUND',
  ALREADY_CURRENT: 'USAGE.PLAN.ALREADY_CURRENT',
  UPGRADE_ALREADY_PENDING: 'USAGE.UPGRADE.ALREADY_PENDING',
  QUERY_FAILED: 'USAGE.QUERY.FAILED',
  MUTATION_FAILED: 'USAGE.MUTATION.FAILED',
} as const;

export const USAGE_MESSAGES = {
  USAGE_OK: 'Tenant usage analytics fetched successfully.',
  UPGRADE_REQUESTED: 'Plan upgrade request submitted successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access usage analytics.',
  ERR_INVALID_TIER: 'Plan name must be STARTER, GROWTH, PRO, or ENTERPRISE.',
  ERR_NOT_FOUND: 'No active subscription was found for this gym.',
  ERR_PLAN_NOT_FOUND: 'Requested plan tier is not available.',
  ERR_ALREADY_CURRENT: 'Your gym is already subscribed to this plan tier.',
  ERR_UPGRADE_ALREADY_PENDING: 'A plan upgrade request is already pending for your gym.',
  ERR_QUERY_FAILED: 'Unable to load usage analytics at this time.',
  ERR_MUTATION_FAILED: 'Unable to submit plan upgrade request at this time.',
} as const;
