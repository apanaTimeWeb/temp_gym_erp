// RESPONSIBILITY: Module-local constants, error codes, i18n keys, cache config, and validation bounds for referrals-rewards (Rules 0H, 5, 107).
// FLOW: Shared strictly within manager-reports-referrals/referrals-rewards (zero cross-module sharing).

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const REFERRAL_AUDIT_ENTITY = 'referral' as const;

/** Safe public message keys (resolved cleanly via co-located EN/HI locales). */
export const REFERRAL_MESSAGES = {
  CREATED: 'Referral logged successfully.',
  CLAIMED: 'Referral reward claimed successfully.',
} as const;

/** Stable domain error codes matching DOMAIN.ENTITY.REASON taxonomy (Rule 5). */
export const REFERRAL_ERROR_CODES = {
  UNAUTHENTICATED: 'REFERRALS.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'REFERRALS.REFERRAL.INVALID_ID',
  NOT_FOUND: 'REFERRALS.REFERRAL.NOT_FOUND',
  REFERRER_NOT_FOUND: 'REFERRALS.REFERRER.NOT_FOUND',
  REFERRER_BLACKLISTED: 'REFERRALS.REFERRER.BLACKLISTED',
  SOURCE_NOT_FOUND: 'REFERRALS.SOURCE.NOT_FOUND',
  DUPLICATE_PHONE: 'REFERRALS.REFERRAL.DUPLICATE_PHONE',
  NOT_ELIGIBLE_CLAIM: 'REFERRALS.REWARD.NOT_ELIGIBLE',
  ALREADY_CLAIMED: 'REFERRALS.REWARD.ALREADY_CLAIMED',
  REWARD_EXPIRED: 'REFERRALS.REWARD.EXPIRED',
  QUERY_FAILED: 'REFERRALS.REFERRAL.QUERY_FAILED',
  MUTATION_FAILED: 'REFERRALS.REFERRAL.MUTATION_FAILED',
} as const;

/** Co-located i18n lookup keys (Rule 107). */
export const REFERRAL_I18N_KEYS = {
  UNAUTHENTICATED: 'referrals_rewards.errors.unauthenticated',
  INVALID_ID: 'referrals_rewards.errors.invalid_id',
  NOT_FOUND: 'referrals_rewards.errors.not_found',
  REFERRER_NOT_FOUND: 'referrals_rewards.errors.referrer_not_found',
  REFERRER_BLACKLISTED: 'referrals_rewards.errors.referrer_blacklisted',
  SOURCE_NOT_FOUND: 'referrals_rewards.errors.source_not_found',
  DUPLICATE_PHONE: 'referrals_rewards.errors.duplicate_phone',
  NOT_ELIGIBLE_CLAIM: 'referrals_rewards.errors.not_eligible_claim',
  ALREADY_CLAIMED: 'referrals_rewards.errors.already_claimed',
  REWARD_EXPIRED: 'referrals_rewards.errors.reward_expired',
  QUERY_FAILED: 'referrals_rewards.errors.query_failed',
  MUTATION_FAILED: 'referrals_rewards.errors.mutation_failed',
} as const;

/** Canonical validation regex patterns for referrals-rewards. */
export const REFERRAL_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  PHONE_IN: /^(\+?91[\s-]?)?[0-9]{10}$/,
  ISO_CURRENCY: /^[A-Z]{3}$/,
} as const;

/** Pagination and field length bounds matching FE schemas. */
export const REFERRAL_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LEN: 120,
  NAME_MIN: 2,
  NAME_MAX: 120,
  REFERRER_ID_MAX: 64,
  PHONE_MAX: 20,
  MAX_REWARD_MINOR: 100_000_000,
} as const;

/** Default ISO-4217 currency code when none is supplied (Rule 109). */
export const REFERRAL_DEFAULT_CURRENCY = 'INR' as const;

/** Redis cache namespace & version-token config (branch-scoped, post-commit bump — Rule 106). */
export const REFERRAL_CACHE_CONFIG = {
  NAMESPACE: 'manager:referrals-rewards',
  LIST_VERSION_KEY: 'list-version',
  TTL_SECONDS: 300,
} as const;
