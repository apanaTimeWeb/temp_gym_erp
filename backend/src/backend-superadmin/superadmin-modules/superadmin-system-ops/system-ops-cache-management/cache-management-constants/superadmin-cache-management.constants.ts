// RESPONSIBILITY: Local event names, error codes, Redis namespace prefixes, and scan limits (Rules 6, 50, 106).
// FLOW: Domain, services, exceptions, and repositories -> SUPERADMIN_CACHE_*.

/** Outbox event names registered centrally in EVENT_REGISTRY.SUPERADMIN. */
export const SUPERADMIN_CACHE_EVENTS = Object.freeze({
  GLOBAL_FLUSHED: 'SUPERADMIN.CACHE.GLOBAL_FLUSHED',
  TENANT_FLUSHED: 'SUPERADMIN.CACHE.TENANT_FLUSHED',
} as const);

/** Structured 3-part domain error codes for cache-management exceptions. */
export const SUPERADMIN_CACHE_ERROR_CODES = Object.freeze({
  UNAUTHENTICATED: 'CACHE.AUTH.REQUIRED',
  REDIS_UNAVAILABLE: 'CACHE.REDIS.UNAVAILABLE',
  TENANT_NOT_FOUND: 'CACHE.TENANT.NOT_FOUND',
} as const);

/** Immutable audit entity type matching MASTER_DB / operational resource. */
export const CACHE_AUDIT_ENTITY_TYPE = 'redis_cache';

/** Operational prefix and safe SCAN/UNLINK batch limits (never FLUSHALL/FLUSHDB). */
export const CACHE_LIMITS = Object.freeze({
  KEY_PREFIX: 'cache:',
  SCAN_BATCH_SIZE: 500,
  MAX_SCAN_ITERATIONS: 200,
  MAX_TENANTS_LIST: 500,
  MAX_FLUSH_TENANT_IDS: 100,
} as const);
