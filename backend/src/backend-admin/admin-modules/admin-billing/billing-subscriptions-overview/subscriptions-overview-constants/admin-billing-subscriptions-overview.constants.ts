// RESPONSIBILITY: Centralizes cache config, events, error codes, and safe messages for billing-subscriptions-overview.
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

import { EVENT_REGISTRY } from '@/core/event-registry.constants';

export const SUB_OVERVIEW_AUDIT_ENTITY = 'PLATFORM_SAAS_SUBSCRIPTION';

export const SUB_OVERVIEW_EVENTS = {
  AUTO_RENEW_TOGGLED: EVENT_REGISTRY.ADMIN.BILLING_SUBSCRIPTION_AUTO_RENEW_TOGGLED,
} as const;

export const SUB_OVERVIEW_CACHE_CONFIG = {
  NAMESPACE: 'admin_sub_overview',
  TTL_SECONDS: 45,
} as const;

export const SUB_OVERVIEW_ERROR_CODES = {
  UNAUTHENTICATED: 'SUB_OVERVIEW.AUTH.UNAUTHENTICATED',
  NOT_FOUND: 'SUB_OVERVIEW.NOT_FOUND',
  QUERY_FAILED: 'SUB_OVERVIEW.QUERY.FAILED',
  MUTATION_FAILED: 'SUB_OVERVIEW.MUTATION.FAILED',
} as const;

export const SUB_OVERVIEW_MESSAGES = {
  SUBSCRIPTION_OK: 'Current subscription fetched successfully.',
  KPIS_OK: 'Subscription KPIs fetched successfully.',
  AUTO_RENEW_UPDATED: 'Subscription auto-renewal updated successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to access subscription overview.',
  ERR_NOT_FOUND: 'No active subscription was found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load subscription overview at this time.',
  ERR_MUTATION_FAILED: 'Unable to update subscription auto-renewal at this time.',
} as const;
