// RESPONSIBILITY: Centralizes limits, cache config, sort allowlist, events, and error codes for billing-plans-catalog (Rules 44, 50, 70, 95, 106, 109).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Canonical tier filter including ALL sentinel. */
export enum PlanTierFilter {
  ALL = 'ALL',
  BRONZE = 'BRONZE',
  SILVER = 'SILVER',
  GOLD = 'GOLD',
}

/** Allowlisted sortable columns for membership_plans SQL queries (Rule 70 SQLi prevention). */
export const PLAN_SORT_COLUMN_MAP = {
  name: 'mp."name"',
  tier: 'mp."tier"',
  price1Month: 'mp."price_1_month_minor"',
  price12Month: 'mp."price_12_month_minor"',
  createdAt: 'mp."created_at"',
} as const;

export type PlanSortKey = keyof typeof PLAN_SORT_COLUMN_MAP;
export type PlanSortDirection = 'asc' | 'desc';

/** Query bounds, integer minor-unit ceilings, and tax BPS bounds (Rule 109). */
export const PLANS_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
  MAX_SEARCH_LENGTH: 120,
  MAX_CODE_LENGTH: 40,
  MAX_NAME_LENGTH: 120,
  MAX_DESCRIPTION_LENGTH: 300,
  MAX_FEATURES: 30,
  MAX_FEATURE_LENGTH: 120,
  MAX_PRICE_MINOR: 100_000_000,
  MAX_PT_SESSIONS: 500,
  MAX_TAX_BPS: 10_000,
  MAX_DURATION_DAYS: 3_650,
  DEFAULT_DURATION_DAYS: 30,
  DEFAULT_CURRENCY: 'INR',
} as const;

/** Scoped Redis cache metadata (invalidated strictly onAfterCommit — Rule 106). */
export const PLANS_CACHE_CONFIG = {
  NAMESPACE: 'admin-billing-plans',
  LIST_PREFIX: 'list',
  TTL_SECONDS: 60,
} as const;

export const PLANS_AUDIT_ENTITY = 'membership_plans';

/** Authoritative local event constants mirrored into EVENT_REGISTRY.ADMIN (Rule 50). */
export const PLANS_EVENTS = {
  CREATED: 'BILLING.PLAN.CREATED',
  UPDATED: 'BILLING.PLAN.UPDATED',
  DELETED: 'BILLING.PLAN.DELETED',
} as const;

export const PLANS_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_4217: /^[A-Z]{3}$/,
} as const;

/** Stable machine-readable error codes (never translated). */
export const PLANS_ERROR_CODES = {
  UNAUTHENTICATED: 'PLANS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'PLANS.ID.INVALID',
  INVALID_CURRENCY: 'PLANS.CURRENCY.INVALID',
  INVALID_TAX_RATE: 'PLANS.TAX_RATE.INVALID',
  INVALID_NAME: 'PLANS.NAME.INVALID',
  INVALID_CODE: 'PLANS.CODE.INVALID',
  INVALID_FEATURES: 'PLANS.FEATURES.INVALID',
  NOT_FOUND: 'PLANS.PLAN.NOT_FOUND',
  DUPLICATE_CODE: 'PLANS.CODE.DUPLICATE',
  PLAN_IN_USE: 'PLANS.PLAN.IN_USE',
  QUERY_FAILED: 'PLANS.QUERY.FAILED',
  MUTATION_FAILED: 'PLANS.MUTATION.FAILED',
} as const;

/** Public safe messages (zero raw exception/SQL leaks). */
export const PLANS_MESSAGES = {
  LIST_LOADED: 'Membership plans loaded successfully.',
  DETAIL_LOADED: 'Membership plan loaded successfully.',
  CREATED: 'Membership plan created successfully.',
  UPDATED: 'Membership plan updated successfully.',
  DELETED: 'Membership plan deleted successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to manage membership plans.',
  ERR_INVALID_ID: 'Plan identifier must be a valid UUID.',
  ERR_INVALID_CURRENCY: 'Currency must be a valid 3-letter uppercase ISO-4217 code.',
  ERR_INVALID_TAX_RATE: 'Tax rate must be between 0 and 100 percent (up to 2 decimal places).',
  ERR_INVALID_NAME: 'Plan name must contain at least 2 valid characters.',
  ERR_INVALID_CODE: 'Plan code must contain at least 1 valid character.',
  ERR_INVALID_FEATURES: 'Plan must include at least 1 valid non-empty feature.',
  ERR_NOT_FOUND: 'Membership plan was not found for this gym.',
  ERR_DUPLICATE_CODE: 'An active membership plan with this code already exists in this gym.',
  ERR_PLAN_IN_USE: 'Cannot delete plan while active or pending member subscriptions reference it.',
  ERR_QUERY_FAILED: 'Unable to load membership plans at this time.',
  ERR_MUTATION_FAILED: 'Unable to save membership plan changes at this time.',
} as const;
