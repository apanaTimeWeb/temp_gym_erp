// RESPONSIBILITY: Module-local constants, error codes, i18n keys, cache config & bounds for store-products-catalog (Rules 0H, 5, 107).
// FLOW: Shared strictly within manager-sales-billing/store-products-catalog (zero cross-module sharing).

/** Audit entity identifier stored in TENANT_DB.audit_logs.entity_type. */
export const STORE_PRODUCT_AUDIT_ENTITY = 'store_product' as const;

/** Safe public message keys for successful mutations. */
export const STORE_PRODUCT_MESSAGES = {
  CREATED: 'Product created successfully.',
  UPDATED: 'Product updated successfully.',
  DELETED: 'Product deleted successfully.',
} as const;

/** Stable domain error codes matching DOMAIN.ENTITY.REASON taxonomy (Rule 5). */
export const STORE_PRODUCT_ERROR_CODES = {
  UNAUTHENTICATED: 'STORE.AUTH.UNAUTHENTICATED',
  INVALID_ID: 'STORE.PRODUCT.INVALID_ID',
  EMPTY_UPDATE: 'STORE.PRODUCT.EMPTY_UPDATE',
  NOT_FOUND: 'STORE.PRODUCT.NOT_FOUND',
  DUPLICATE_SKU: 'STORE.PRODUCT.DUPLICATE_SKU',
  INVALID_IMAGE_URL: 'STORE.PRODUCT.INVALID_IMAGE_URL',
  QUERY_FAILED: 'STORE.PRODUCT.QUERY_FAILED',
  MUTATION_FAILED: 'STORE.PRODUCT.MUTATION_FAILED',
} as const;

/** Co-located i18n lookup keys (Rule 107). */
export const STORE_PRODUCT_I18N_KEYS = {
  UNAUTHENTICATED: 'store_products_catalog.errors.unauthenticated',
  INVALID_ID: 'store_products_catalog.errors.invalid_id',
  EMPTY_UPDATE: 'store_products_catalog.errors.empty_update',
  NOT_FOUND: 'store_products_catalog.errors.not_found',
  DUPLICATE_SKU: 'store_products_catalog.errors.duplicate_sku',
  INVALID_IMAGE_URL: 'store_products_catalog.errors.invalid_image_url',
  QUERY_FAILED: 'store_products_catalog.errors.query_failed',
  MUTATION_FAILED: 'store_products_catalog.errors.mutation_failed',
} as const;

/** Canonical validation regex patterns. */
export const STORE_PRODUCT_PATTERNS = {
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  ISO_CURRENCY: /^[A-Z]{3}$/,
  SAFE_IMAGE_URL: /^https:\/\/[^\s]+$/i,
} as const;

/** Pagination, stock, and field length bounds matching FE schemas. */
export const STORE_PRODUCT_LIMITS = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
  MAX_SEARCH_LEN: 120,
  NAME_MIN: 2,
  NAME_MAX: 140,
  CATEGORY_MAX: 64,
  SKU_MAX: 64,
  BARCODE_MAX: 64,
  UNIT_MAX: 40,
  DESC_MAX: 1000,
  IMAGE_URL_MAX: 500,
  MAX_PRICE_MINOR: 1_000_000_000,
  MAX_STOCK_QTY: 1_000_000,
  DEFAULT_REORDER_THRESHOLD: 10,
} as const;

/** Default ISO-4217 currency code (Rule 109). */
export const STORE_PRODUCT_DEFAULT_CURRENCY = 'INR' as const;

/** Redis cache namespace & version-token config (branch-scoped, post-commit bump — Rule 106). */
export const STORE_PRODUCT_CACHE_CONFIG = {
  NAMESPACE: 'manager:store-products-catalog',
  LIST_VERSION_KEY: 'list-version',
  TTL_SECONDS: 300,
} as const;
