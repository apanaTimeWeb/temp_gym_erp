// RESPONSIBILITY: Defines constants, tier enum, limits, sort allowlists, cache config, error codes, and messages for membership-lifecycle (Rules 5, 46, 95, 109).
// FLOW: membership-lifecycle DTOs, services, repos, and exceptions -> single source of module constants.

/** Tier enum matching TENANT_DB.mem_plans_tier_enum 1:1. */
export enum MembershipPlanTier {
  BRONZE = 'BRONZE',
  SILVER = 'SILVER',
  GOLD = 'GOLD',
}

/** Plan status query filter. */
export enum PlanStatusFilter {
  ALL = 'ALL',
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

/** Input bounds aligned with frontend Zod schemas and DB constraints. */
export const MEMBERSHIP_LIMITS = {
  MIN_NAME_LENGTH: 1,
  MAX_NAME_LENGTH: 120,
  MAX_DESCRIPTION_LENGTH: 300,
  MAX_NOTE_LENGTH: 300,
  MAX_FEATURE_LENGTH: 120,
  MAX_FEATURES_COUNT: 50,
  MAX_PRICE_MINOR: 999_999_999,
  MAX_TAX_RATE_PCT: 100,
  MAX_PT_SESSIONS: 500,
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_DURATION_DAYS: 30,
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  RENEWAL_WINDOW_DAYS: 30,
} as const;

/** Strict allowlist mapping API sortBy keys to SQL column expressions. */
export const PLAN_SORT_COLUMN_MAP: Record<string, string> = {
  name: 'p."name"',
  tier: 'p."tier"',
  price1Month: 'p."price_1_month_minor"',
  createdAt: 'p."created_at"',
  updatedAt: 'p."updated_at"',
};

/** Validation regex patterns. */
export const MEMBERSHIP_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
  ISO_CURRENCY: /^[A-Z]{3}$/,
} as const;

/** Redis cache namespace & TTL settings. */
export const MEMBERSHIP_CACHE_CONFIG = {
  NAMESPACE: 'manager-membership-lifecycle',
  VERSION_KEY: 'plans:ver',
  TTL_SECONDS: 45,
} as const;

/** Audit entity identifiers stored in TENANT_DB.audit_logs.entity_type. */
export const MEMBERSHIP_AUDIT_ENTITIES = {
  PLAN: 'membership_plan',
  SUBSCRIPTION: 'member_subscription',
  CHANGE_REQUEST: 'membership_change_request',
} as const;

/** Canonical DOMAIN.ENTITY.REASON error codes. */
export const MEMBERSHIP_ERROR_CODES = {
  UNAUTHENTICATED: 'MEMBERSHIP.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'MEMBERSHIP.RESOURCE.INVALID_ID',
  INVALID_DATE_RANGE: 'MEMBERSHIP.DATE.INVALID_RANGE',
  PLAN_NOT_FOUND: 'MEMBERSHIP.PLAN.NOT_FOUND',
  PLAN_DUPLICATE: 'MEMBERSHIP.PLAN.DUPLICATE',
  PLAN_IN_USE: 'MEMBERSHIP.PLAN.IN_USE',
  PLAN_PRICE_MISSING: 'MEMBERSHIP.PLAN.PRICE_MISSING',
  PLAN_FREEZE_DISALLOWED: 'MEMBERSHIP.PLAN.FREEZE_DISALLOWED',
  MEMBER_NOT_FOUND: 'MEMBERSHIP.MEMBER.NOT_FOUND',
  MEMBER_BLACKLISTED: 'MEMBERSHIP.MEMBER.BLACKLISTED',
  SUBSCRIPTION_NOT_FOUND: 'MEMBERSHIP.SUBSCRIPTION.NOT_FOUND',
  SUBSCRIPTION_ALREADY_ACTIVE: 'MEMBERSHIP.SUBSCRIPTION.ALREADY_ACTIVE',
  SUBSCRIPTION_NOT_FREEZABLE: 'MEMBERSHIP.SUBSCRIPTION.NOT_FREEZABLE',
  SUBSCRIPTION_NOT_FROZEN: 'MEMBERSHIP.SUBSCRIPTION.NOT_FROZEN',
  SUBSCRIPTION_NOT_CANCELLABLE: 'MEMBERSHIP.SUBSCRIPTION.NOT_CANCELLABLE',
  BRANCH_NOT_FOUND: 'MEMBERSHIP.BRANCH.NOT_FOUND',
  SAME_BRANCH_TRANSFER: 'MEMBERSHIP.SUBSCRIPTION.SAME_BRANCH',
  QUERY_FAILED: 'MEMBERSHIP.LIFECYCLE.QUERY_FAILED',
  MUTATION_FAILED: 'MEMBERSHIP.LIFECYCLE.MUTATION_FAILED',
} as const;

/** Default safe public API messages (localized via co-located EN/HI JSON files). */
export const MEMBERSHIP_MESSAGES = {
  PLAN_CREATED: 'Membership plan created successfully.',
  PLAN_UPDATED: 'Membership plan updated successfully.',
  PLAN_DELETED: 'Membership plan deleted successfully.',
  CHANGE_REQUEST_CREATED: 'Plan change request submitted successfully.',
  ACTIVATED: 'Membership activated successfully.',
  RENEWED: 'Membership renewed successfully.',
  FROZEN: 'Membership freeze applied successfully.',
  UNFROZEN: 'Membership unfrozen and expiry extended successfully.',
  CANCELLED: 'Membership cancelled successfully.',
  TRANSFERRED: 'Member transferred to target branch successfully.',
} as const;
