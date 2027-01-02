// RESPONSIBILITY: Centralizes cache config, events, regex patterns, error codes, and safe messages for billing-subscription-payment-methods (Rules 35, 44, 50, 106).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Scoped Redis cache metadata (invalidated strictly onAfterCommit — Rule 106). */
export const PAYMENT_METHODS_CACHE_CONFIG = {
  NAMESPACE: 'admin-billing-payment-methods',
  LIST_PREFIX: 'list',
  TTL_SECONDS: 60,
} as const;

export const PAYMENT_METHODS_AUDIT_ENTITY = 'tenant_payment_methods';

/** Authoritative local event constants mirrored into EVENT_REGISTRY.ADMIN (Rule 50). */
export const PAYMENT_METHODS_EVENTS = {
  ADDED: 'BILLING.PAYMENT_METHOD.ADDED',
  DEFAULT_SET: 'BILLING.PAYMENT_METHOD.DEFAULT_SET',
  REMOVED: 'BILLING.PAYMENT_METHOD.REMOVED',
} as const;

export const PAYMENT_METHODS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  LAST4: /^[0-9]{4}$/,
} as const;

/** Stable machine-readable error codes (never translated). */
export const PAYMENT_METHODS_ERROR_CODES = {
  UNAUTHENTICATED: 'PAYMENT_METHODS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'PAYMENT_METHODS.ID.INVALID',
  NOT_FOUND: 'PAYMENT_METHODS.METHOD.NOT_FOUND',
  CANNOT_REMOVE_DEFAULT: 'PAYMENT_METHODS.METHOD.IS_DEFAULT',
  DEFAULT_CONFLICT: 'PAYMENT_METHODS.DEFAULT.CONFLICT',
  QUERY_FAILED: 'PAYMENT_METHODS.QUERY.FAILED',
  MUTATION_FAILED: 'PAYMENT_METHODS.MUTATION.FAILED',
} as const;

/** Public safe fallback messages (zero gateway token / SQL / exception leakage). */
export const PAYMENT_METHODS_MESSAGES = {
  LIST_LOADED: 'Payment methods loaded successfully.',
  ADDED: 'Payment method added successfully.',
  DEFAULT_UPDATED: 'Default payment method updated.',
  REMOVED: 'Payment method removed successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to manage payment methods.',
  ERR_INVALID_ID: 'Payment method identifier must be a valid UUID.',
  ERR_NOT_FOUND: 'Payment method was not found for this gym.',
  ERR_CANNOT_REMOVE_DEFAULT: 'Choose another default payment method before removing this one.',
  ERR_DEFAULT_CONFLICT: 'Another default payment method change conflicted; please retry.',
  ERR_QUERY_FAILED: 'Unable to load payment methods at this time.',
  ERR_MUTATION_FAILED: 'Unable to update payment method at this time.',
} as const;
