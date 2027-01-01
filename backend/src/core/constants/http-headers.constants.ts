// RESPONSIBILITY: Single source of truth for core HTTP header constants across middleware, guards, interceptors, and adapters.
// FLOW: Incoming/outgoing HTTP requests -> HTTP_HEADERS -> consistent header reading & writing.

/**
 * Canonical HTTP headers used across backend-auth, backend-public, and all role containers.
 * Rules covered: 14 (requestId), 51 (deprecation), 81 (stub), 103 (idempotency), 106 (cache), 120 (mobile compat).
 */
export const HTTP_HEADERS = {
  AUTHORIZATION: 'authorization',
  BEARER_PREFIX: 'Bearer ',
  ACCEPT_LANGUAGE: 'accept-language',
  CONTENT_TYPE: 'content-type',
  CONTENT_TYPE_JSON: 'application/json',
  CONTENT_TYPE_MARKDOWN: 'text/markdown; charset=utf-8',
  IDEMPOTENCY_KEY: 'idempotency-key',
  X_IDEMPOTENCY_KEY: 'x-idempotency-key',
  X_REQUEST_ID: 'x-request-id',
  X_CACHE: 'x-cache',
  X_CLIENT_PLATFORM: 'x-client-platform',
  X_CLIENT_VERSION: 'x-client-version',
  X_STUB_RESPONSE: 'x-stub-response',
  DEPRECATION: 'deprecation',
  SUNSET: 'sunset',
  CACHE_CONTROL: 'cache-control',
} as const;

/**
 * Disambiguated X-Cache header values (Rule 0G-C & Rule 103).
 * Mutating idempotency replay MUST emit IDEMPOTENCY_HIT — never conflate with GET HIT/MISS.
 */
export const CACHE_HEADER_VALUES = {
  HIT: 'HIT',
  MISS: 'MISS',
  BYPASS: 'BYPASS',
  IDEMPOTENCY_HIT: 'IDEMPOTENCY_HIT',
} as const;
