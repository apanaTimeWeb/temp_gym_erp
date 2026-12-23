// RESPONSIBILITY: Centralizes all API rate-limit tiers so controllers never hardcode request ceilings (Rule 44).
// FLOW: @RateLimitTier(RATE_LIMIT_TIERS.*) -> Rate limit guard / Redis sliding window limiter.

/**
 * Rate limit tier definition consumed by Redis-backed rate limiting (Rule 0G-C & Rule 44).
 */
export interface RateLimitTierConfig {
  /** Logical tier identifier for logs, metrics, and decorators. */
  readonly id: string;
  /** Sliding window length in seconds. */
  readonly windowSeconds: number;
  /** Maximum requests allowed within the window per key (IP or user+tenant). */
  readonly maxRequests: number;
}

/**
 * Single authoritative registry of API rate limit tiers.
 * AI Notes: Reference these constants — NEVER hardcode raw numeric limits in controllers (Rule 44).
 */
export const RATE_LIMIT_TIERS = {
  PUBLIC_AUTH: { id: 'PUBLIC_AUTH', windowSeconds: 60, maxRequests: 5 },
  PUBLIC_AUTH_REFRESH: { id: 'PUBLIC_AUTH_REFRESH', windowSeconds: 60, maxRequests: 20 },
  PUBLIC_FORM: { id: 'PUBLIC_FORM', windowSeconds: 60, maxRequests: 10 },
  AUTHENTICATED_READ: { id: 'AUTHENTICATED_READ', windowSeconds: 60, maxRequests: 100 },
  AUTHENTICATED_WRITE: { id: 'AUTHENTICATED_WRITE', windowSeconds: 60, maxRequests: 40 },
  EXPORT: { id: 'EXPORT', windowSeconds: 60, maxRequests: 2 },
  WEBHOOK: { id: 'WEBHOOK', windowSeconds: 60, maxRequests: 120 },
  HEALTH_PROBE: { id: 'HEALTH_PROBE', windowSeconds: 60, maxRequests: 300 },
} as const satisfies Record<string, RateLimitTierConfig>;

/** Union of valid centralized rate-limit tier names. */
export type RateLimitTierName = keyof typeof RATE_LIMIT_TIERS;
