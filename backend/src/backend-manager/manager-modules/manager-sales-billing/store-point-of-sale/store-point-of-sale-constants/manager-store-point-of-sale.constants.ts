// RESPONSIBILITY: Module-local constants, limits, payment enums, and DOMAIN.ENTITY.REASON error codes (Rules 5, 95, 107).
// FLOW: DTOs/Domain/Exceptions/Service/Repository -> import immutable constants.

/** Canonical payment methods matching TENANT_DB.store_orders CHECK `CHK_store_orders_method_valid`. */
export const STORE_POS_PAYMENT_METHODS = [
  'CASH',
  'UPI',
  'CARD',
  'BANK_TRANSFER',
  'CHEQUE',
  'ONLINE_GATEWAY',
] as const;
export type StorePosPaymentMethod = (typeof STORE_POS_PAYMENT_METHODS)[number];

/** Canonical authoritative order statuses persisted by POS checkout (Rule 95). */
export const STORE_POS_ORDER_STATUS_PAID = 'PAID' as const;
export const STORE_POS_RETURN_STATUS_NONE = 'NONE' as const;

/** Stable error codes in DOMAIN.ENTITY.REASON format (Rule 5). */
export const STORE_POS_ERROR_CODES = {
  UNAUTHENTICATED: 'STORE.POS.UNAUTHENTICATED',
  INVALID_ORDER: 'STORE.POS.INVALID_ORDER',
  INVALID_PAYMENT_METHOD: 'STORE.POS.INVALID_PAYMENT_METHOD',
  INVALID_MEMBER_ID: 'STORE.POS.INVALID_MEMBER_ID',
  INVALID_TOTAL: 'STORE.POS.INVALID_TOTAL',
  MIXED_CURRENCY: 'STORE.POS.MIXED_CURRENCY',
  PRODUCT_UNAVAILABLE: 'STORE.POS.PRODUCT_UNAVAILABLE',
  INSUFFICIENT_STOCK: 'STORE.POS.INSUFFICIENT_STOCK',
  ORDER_NUMBER_CONFLICT: 'STORE.POS.ORDER_NUMBER_CONFLICT',
  CHECKOUT_FAILED: 'STORE.POS.CHECKOUT_FAILED',
} as const;

/** Bounds guarding POS cart size, quantities, notes, and currency codes. */
export const STORE_POS_LIMITS = {
  MAX_ITEMS: 100,
  MAX_ITEM_QTY: 1000,
  MAX_NOTES_LEN: 500,
  MAX_CUSTOMER_NAME_LEN: 120,
  MAX_METHOD_LEN: 40,
  DEFAULT_CURRENCY: 'INR',
  DEFAULT_TIMEZONE: 'Asia/Kolkata',
} as const;

/** Human-facing success messages (EN default; localized via store-point-of-sale-locales/). */
export const STORE_POS_MESSAGES = {
  ORDER_CREATED: 'Order created.',
} as const;

/** Strict UUID pattern validating member/product identifiers. */
export const STORE_POS_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
