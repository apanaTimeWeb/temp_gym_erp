/**
 * Domain error & idempotency utilities for Reports Center mutations and queries.
 */

export class SuperadminAnalyticsReportsCenterDomainError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'SuperadminAnalyticsReportsCenterDomainError';
    this.statusCode = statusCode;
  }
}

/** Surfaces verified 4xx domain feedback while hiding infrastructure exception details. */
export function resolveSuperadminAnalyticsReportsCenterFeedback(error: unknown, fallback: string): string {
  if (
    error instanceof Error &&
    (error.name === 'SuperadminAnalyticsReportsCenterDomainError' || error.name.endsWith('FormApiError')) &&
    error.message.trim()
  ) {
    return error.message.trim();
  }
  return fallback;
}

/** Generates an RFC-4122 UUIDv4 idempotency key for mutating export intents. */
export function createSuperadminAnalyticsReportsCenterIdempotencyKey(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  }
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
