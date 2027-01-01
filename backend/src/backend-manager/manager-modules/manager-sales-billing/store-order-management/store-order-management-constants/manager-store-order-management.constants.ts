// RESPONSIBILITY: Module-local constants, error codes, i18n keys, and filter bounds for store-order-management (Rules 0H, 5, 107).
// FLOW: Shared strictly within manager-sales-billing/store-order-management (zero cross-module sharing).

/** Allowed store order payment method codes matching DB CHECK `CHK_store_orders_method_valid`. */
export const STORE_ORDER_PAYMENT_METHODS = [
  'CASH',
  'UPI',
  'CARD',
  'BANK_TRANSFER',
  'CHEQUE',
  'ONLINE_GATEWAY',
] as const;

export type StoreOrderPaymentMethod = (typeof STORE_ORDER_PAYMENT_METHODS)[number];

/** Honest fallback label when a legacy DB order row has NULL method (never invents CASH). */
export const STORE_ORDER_UNSPECIFIED_METHOD = 'UNSPECIFIED' as const;

/** Stable domain error codes matching DOMAIN.ENTITY.REASON taxonomy (Rule 5). */
export const STORE_ORDER_ERROR_CODES = {
  UNAUTHENTICATED: 'STORE.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'STORE.ORDER.INVALID_ID',
  INVALID_DATE_RANGE: 'STORE.ORDER.INVALID_DATE_RANGE',
  NOT_FOUND: 'STORE.ORDER.NOT_FOUND',
  QUERY_FAILED: 'STORE.ORDER.QUERY_FAILED',
} as const;

/** Co-located i18n lookup keys (Rule 107). */
export const STORE_ORDER_I18N_KEYS = {
  UNAUTHENTICATED: 'store_order_management.errors.unauthenticated',
  INVALID_ID: 'store_order_management.errors.invalid_id',
  INVALID_DATE_RANGE: 'store_order_management.errors.invalid_date_range',
  NOT_FOUND: 'store_order_management.errors.not_found',
  QUERY_FAILED: 'store_order_management.errors.query_failed',
} as const;

/** Canonical validation regex patterns. */
export const STORE_ORDER_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  ISO_DATE: /^\d{4}-\d{2}-\d{2}$/,
} as const;

/** Pagination and filter bounds. */
export const STORE_ORDER_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LEN: 120,
} as const;
