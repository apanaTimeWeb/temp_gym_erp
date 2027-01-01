// RESPONSIBILITY: Module-local CSPRNG UUIDv4 idempotency-key generator for reports_overview mutations.

/**
 * @description Generates a UUIDv4 idempotency key using Web Crypto so retries share one key per user intent.
 * @dependencies Browser/Node Web Crypto API (`crypto.randomUUID` or `crypto.getRandomValues`).
 * @edge-case Falls back to RFC 4122 v4 byte construction when `crypto.randomUUID` is unavailable.
 */
export function createManagerReportsOverviewIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
