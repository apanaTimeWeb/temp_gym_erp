// RESPONSIBILITY: Local constants, allowed sort fields, events, error codes, and i18n keys for affiliates-management (Rules 5, 0A.2 #7, 64, 107).
// FLOW: DTO/Exceptions/Repositories/Services -> local constants -> zero sibling imports.

/** Frontend-facing wire status values matching AffiliateStatusSchema 1:1. */
export const AFFILIATE_WIRE_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type AffiliateWireStatus = (typeof AFFILIATE_WIRE_STATUSES)[number];

/** Query status filter allowlist. */
export const AFFILIATE_STATUS_FILTERS = ['ALL', 'ACTIVE', 'INACTIVE'] as const;
export type AffiliateStatusFilter = (typeof AFFILIATE_STATUS_FILTERS)[number];

/** Allowlisted dynamic sort columns preventing SQL injection. */
export const AFFILIATE_SORT_COLUMNS = {
  createdAt: '"created_at"',
  name: '"name"',
  commissionEarned: '"commission_earned_minor"',
  totalReferred: '"total_referred"',
} as const;
export type AffiliateSortKey = keyof typeof AFFILIATE_SORT_COLUMNS;

/** Maximum integer supported by sibling platform_affiliate_payouts.amount_minor (`integer`). */
export const PAYOUT_TABLE_INT4_MAX = 2_147_483_647;

/** Local domain events aggregated into src/core/event-registry.constants.ts (Rule 0A.2 #7). */
export const SUPERADMIN_AFFILIATES_EVENTS = {
  CREATED: 'SUPERADMIN.AFFILIATE.CREATED',
  UPDATED: 'SUPERADMIN.AFFILIATE.UPDATED',
  STATUS_CHANGED: 'SUPERADMIN.AFFILIATE.STATUS_CHANGED',
  DELETED: 'SUPERADMIN.AFFILIATE.DELETED',
  COMMISSION_PAID: 'SUPERADMIN.AFFILIATE.COMMISSION_PAID',
} as const;

/** Machine-readable error codes for affiliates-management (Rule 64). */
export const SUPERADMIN_AFFILIATES_ERROR_CODES = {
  NOT_FOUND: 'SUPERADMIN.AFFILIATE.NOT_FOUND',
  DUPLICATE_CODE_OR_EMAIL: 'SUPERADMIN.AFFILIATE.DUPLICATE_PARTNER',
  NO_PENDING_PAYOUT: 'SUPERADMIN.AFFILIATE.NO_PENDING_PAYOUT',
  PAYOUT_LIMIT_EXCEEDED: 'SUPERADMIN.AFFILIATE.PAYOUT_LIMIT_EXCEEDED',
  INVALID_DATE_RANGE: 'SUPERADMIN.AFFILIATE.INVALID_DATE_RANGE',
  INVALID_CONTENT: 'SUPERADMIN.AFFILIATE.INVALID_CONTENT',
} as const;

/** Translation keys backed by management-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_AFFILIATES_I18N_KEYS = {
  NOT_FOUND: 'errors.affiliates_management.notFound',
  DUPLICATE: 'errors.affiliates_management.duplicatePartner',
  NO_PENDING_PAYOUT: 'errors.affiliates_management.noPendingPayout',
  PAYOUT_LIMIT_EXCEEDED: 'errors.affiliates_management.payoutLimitExceeded',
  INVALID_DATE_RANGE: 'errors.affiliates_management.invalidDateRange',
  INVALID_CONTENT: 'errors.affiliates_management.invalidContent',
  CREATED: 'messages.affiliates_management.created',
  UPDATED: 'messages.affiliates_management.updated',
  STATUS_UPDATED: 'messages.affiliates_management.statusUpdated',
  DELETED: 'messages.affiliates_management.deleted',
  COMMISSION_PAID: 'messages.affiliates_management.commissionPaid',
} as const;

/** Canonical success messages matching frontend mock/UI expectations. */
export const SUPERADMIN_AFFILIATES_MESSAGES = {
  CREATED: 'Affiliate created successfully',
  UPDATED: 'Affiliate updated',
  STATUS_UPDATED: 'Status updated',
  DELETED: 'Deleted successfully',
  COMMISSION_PAID: 'Commission paid successfully',
} as const;

/** Referral code format matching frontend AffiliateSchema 1:1. */
export const AFFILIATE_REFERRAL_CODE_PATTERN = /^[A-Za-z0-9]+$/;

/** ISO-4217 3-letter uppercase currency pattern. */
export const AFFILIATE_CURRENCY_PATTERN = /^[A-Z]{3}$/;

/** Masked sentinel prefix preventing accidental overwrite of encrypted bank details on edit. */
export const MASKED_PAYOUT_PREFIX = '****';
