// RESPONSIBILITY: Centralizes cache config, pagination bounds, error codes, and safe messages for billing-subscription-invoices.
// FLOW: DTOs/Domain/Repos/Services/Controllers -> shared module constants.

export const SUB_INVOICES_CACHE_CONFIG = {
  NAMESPACE: 'admin_sub_invoices',
  TTL_SECONDS: 45,
} as const;

export const SUB_INVOICES_PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_PAGE: 10_000,
} as const;

export const SUB_INVOICES_STATUSES = [
  'DRAFT',
  'ISSUED',
  'PAID',
  'OVERDUE',
  'FAILED',
  'VOID',
] as const;

export const SUB_INVOICES_ERROR_CODES = {
  UNAUTHENTICATED: 'SUB_INVOICES.AUTH.UNAUTHENTICATED',
  INVALID_STATUS: 'SUB_INVOICES.STATUS.INVALID',
  QUERY_FAILED: 'SUB_INVOICES.QUERY.FAILED',
} as const;

export const SUB_INVOICES_MESSAGES = {
  LIST_OK: 'Subscription invoices fetched successfully.',
  ERR_UNAUTHENTICATED: 'Authentication required to view subscription invoices.',
  ERR_INVALID_STATUS: 'Invoice status filter must be ALL, DRAFT, ISSUED, PAID, OVERDUE, FAILED, or VOID.',
  ERR_QUERY_FAILED: 'Unable to load subscription invoices at this time.',
} as const;
