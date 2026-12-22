// RESPONSIBILITY: Generates CSPRNG UUIDv4 idempotency keys for maintenance mutations.
/**
 * @description Generates a RFC 4122 UUIDv4 string using Web Crypto CSPRNG APIs.
 * @dependencies Browser/Node `crypto.randomUUID` or `crypto.getRandomValues`.
 * @edge-case Falls back to `getRandomValues` when `randomUUID` is unavailable without using `Math.random()`.
 */
export function createManagerMaintenanceRequestsIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6]! & 0x0f) | 0x40;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
