// RESPONSIBILITY: Centralizes cache config, canonical enums, limits, error codes, and safe messages for finance-staff-ledger-management (Rules 44, 70, 95, 106, 109, 119).
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

/** Canonical staff ledger entry types (Rule 95 SCREAMING_SNAKE_CASE). */
export enum StaffLedgerEntryType {
  SALARY_GENERATED = 'SALARY_GENERATED',
  SALARY_PAID = 'SALARY_PAID',
  ADVANCE_GIVEN = 'ADVANCE_GIVEN',
  DUE_PAID = 'DUE_PAID',
}

/** Canonical sort keys for staff ledger view. */
export type StaffLedgerSortKey = 'date' | 'type' | 'credit' | 'debit' | 'balance';
export type StaffLedgerSortDirection = 'asc' | 'desc';

export const STAFF_LEDGER_SORT_KEYS: readonly StaffLedgerSortKey[] = [
  'date',
  'type',
  'credit',
  'debit',
  'balance',
] as const;

export const STAFF_LEDGER_LIMITS = {
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
  DEFAULT_CURRENCY: 'INR',
  ALL_SENTINEL: 'ALL',
  MAX_ENTRIES_READ: 5_000,
} as const;

export const STAFF_LEDGER_CACHE_CONFIG = {
  NAMESPACE: 'admin-finance-staff-ledger',
  TTL_SECONDS: 45,
} as const;

export const STAFF_LEDGER_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
} as const;

/** Stable machine-readable error codes (never translated). */
export const STAFF_LEDGER_ERROR_CODES = {
  UNAUTHENTICATED: 'STAFF_LEDGER.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'STAFF_LEDGER.ID.INVALID',
  STAFF_NOT_FOUND: 'STAFF_LEDGER.STAFF.NOT_FOUND',
  BRANCH_NOT_FOUND: 'STAFF_LEDGER.BRANCH.NOT_FOUND',
  QUERY_FAILED: 'STAFF_LEDGER.QUERY.FAILED',
} as const;

/** Public safe fallback messages (zero raw SQL/exception leakage). */
export const STAFF_LEDGER_MESSAGES = {
  SUMMARY_LOADED: 'Staff financial ledger summary loaded successfully.',
  LEDGER_LOADED: 'Staff ledger entries loaded successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to view staff financial ledger.',
  ERR_INVALID_ID: 'Identifier must be a valid UUID.',
  ERR_STAFF_NOT_FOUND: 'Staff member was not found for this gym.',
  ERR_BRANCH_NOT_FOUND: 'Branch was not found for this gym.',
  ERR_QUERY_FAILED: 'Unable to load staff financial ledger at this time.',
} as const;
