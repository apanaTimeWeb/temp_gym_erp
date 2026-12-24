// RESPONSIBILITY: Centralizes cache config, events, limits, regex patterns, error codes, and safe messages for billing-subscription-plans.
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const SUB_PLANS_AUDIT_ENTITY = 'PLATFORM_SAAS_PLAN_UPGRADE_REQUEST';

export const SUB_PLANS_EVENTS = {
  UPGRADE_REQUESTED: EVENT_REGISTRY.ADMIN.BILLING_SUBSCRIPTION_UPGRADE_REQUESTED,
} as const;

export const SUB_PLANS_CACHE_CONFIG = {
  NAMESPACE: 'admin_sub_plans',
  TTL_SECONDS: 45,
} as const;

export const SUB_PLANS_LIMITS = {
  MAX_NOTE_LENGTH: 500,
} as const;

export const SUB_PLANS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

export const SUB_PLANS_ERROR_CODES = {
  UNAUTHENTICATED: 'SUB_PLANS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'SUB_PLANS.ID.INVALID',
  NOT_FOUND: 'SUB_PLANS.NOT_FOUND',
  ALREADY_CURRENT: 'SUB_PLANS.ALREADY_CURRENT',
  UPGRADE_ALREADY_PENDING: 'SUB_PLANS.UPGRADE_ALREADY_PENDING',
  QUERY_FAILED: 'SUB_PLANS.QUERY.FAILED',
  MUTATION_FAILED: 'SUB_PLANS.MUTATION.FAILED',
} as const;

export const SUB_PLANS_MESSAGES = {
  LIST_OK: 'Subscription plans fetched successfully.',
  UPGRADE_REQUESTED: 'Plan upgrade request submitted successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access subscription plans.',
  ERR_INVALID_ID: 'Plan identifier must be a valid UUID.',
  ERR_NOT_FOUND: 'Requested subscription plan was not found or is inactive.',
  ERR_ALREADY_CURRENT: 'Your gym is already subscribed to this plan.',
  ERR_UPGRADE_ALREADY_PENDING: 'A plan upgrade request is already pending for your gym.',
  ERR_QUERY_FAILED: 'Unable to load subscription plans at this time.',
  ERR_MUTATION_FAILED: 'Unable to submit plan upgrade request at this time.',
} as const;
