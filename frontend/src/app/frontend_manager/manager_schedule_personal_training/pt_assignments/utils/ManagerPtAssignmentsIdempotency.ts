// RESPONSIBILITY: Generates CSPRNG UUIDv4 idempotency keys once per user mutation intent inside pt_assignments.

/**
 * @description Returns a UUIDv4 string using Web Crypto CSPRNG (randomUUID with getRandomValues fallback).
 * @dependencies Browser/Node Web Crypto API only.
 * @edge-case Never falls back to Math.random().
 */
export function createManagerPtAssignmentsIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
