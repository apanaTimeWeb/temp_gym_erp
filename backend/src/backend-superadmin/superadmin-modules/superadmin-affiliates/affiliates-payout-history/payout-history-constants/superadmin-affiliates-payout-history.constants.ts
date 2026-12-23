// RESPONSIBILITY: Local constants, status/method enums, allowlisted sort columns, and messages for affiliates-payout-history (Rules 5, 0A.2 #7, 64, 107).
// FLOW: DTO/Repository/Mapper/Service -> local constants -> zero sibling imports.

/** Frontend-facing wire status values matching AffiliatePayoutStatusSchema 1:1. */
export const PAYOUT_WIRE_STATUSES = ['PENDING', 'COMPLETED'] as const;
export type PayoutWireStatus = (typeof PAYOUT_WIRE_STATUSES)[number];

/** Query status filter allowlist. */
export const PAYOUT_STATUS_FILTERS = ['ALL', 'COMPLETED', 'PENDING'] as const;
export type PayoutStatusFilter = (typeof PAYOUT_STATUS_FILTERS)[number];

/** Supported wire payout methods matching AffiliatePayoutMethodSchema 1:1. */
export const PAYOUT_WIRE_METHODS = ['BANK_TRANSFER', 'PAYPAL'] as const;
export type PayoutWireMethod = (typeof PAYOUT_WIRE_METHODS)[number];

/** Allowlisted dynamic sort SQL expressions preventing SQL injection. */
export const PAYOUT_SORT_COLUMNS = {
  paidAt: 'COALESCE(p."paid_at", p."created_at")',
  amount: 'p."amount_minor"',
  status: 'p."status"',
} as const;
export type PayoutSortKey = keyof typeof PAYOUT_SORT_COLUMNS;

/** Machine-readable error codes for affiliates-payout-history (Rule 64). */
export const SUPERADMIN_PAYOUT_HISTORY_ERROR_CODES = {
  UNAUTHENTICATED: 'AUTH.TOKEN.MISSING',
  INVALID_QUERY: 'SUPERADMIN.PAYOUT_HISTORY.INVALID_QUERY',
} as const;

/** Translation keys backed by payout-history-locales/{en,hi} (Rule 107). */
export const SUPERADMIN_PAYOUT_HISTORY_I18N_KEYS = {
  LOADED: 'messages.affiliates_payout_history.loaded',
  UNAUTHENTICATED: 'errors.affiliates_payout_history.unauthenticated',
  INVALID_QUERY: 'errors.affiliates_payout_history.invalidQuery',
} as const;

/** Canonical response message matching frontend mock/UI contract. */
export const SUPERADMIN_PAYOUT_HISTORY_MESSAGES = {
  LOADED: 'Affiliate payout history loaded',
} as const;
