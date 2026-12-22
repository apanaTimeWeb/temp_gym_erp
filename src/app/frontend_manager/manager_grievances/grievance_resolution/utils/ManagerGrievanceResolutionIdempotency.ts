// RESPONSIBILITY: Generates and tracks fingerprint-scoped UUIDv4 Idempotency-Key values for Grievance writes.
export interface ManagerGrievanceIntentIdempotencyState {
  signature: string;
  key: string;
}

/**
 * @description Generates a cryptographically strong UUIDv4 string without `Math.random()`.
 * @dependencies Web Crypto API (`crypto.randomUUID` / `crypto.getRandomValues`).
 * @edge-case Throws if CSPRNG is unavailable rather than emitting weak predictable keys.
 */
export function generateManagerGrievanceResolutionIdempotencyKey(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    globalThis.crypto.getRandomValues(bytes);
    bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
    bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  throw new Error('Secure UUIDv4 generator unavailable');
}

/**
 * @description Returns the same UUIDv4 key when retrying an identical payload and rotates to a new key when the payload changes.
 * @dependencies generateManagerGrievanceResolutionIdempotencyKey.
 * @edge-case Prevents HTTP 409 IDEMPOTENCY_CONFLICT when a user edits a failed request before resubmitting.
 */
export function resolveManagerGrievanceResolutionIntentKey(
  current: ManagerGrievanceIntentIdempotencyState | null | undefined,
  signature: string,
): ManagerGrievanceIntentIdempotencyState {
  if (current && current.signature === signature) {
    return current;
  }
  return { signature, key: generateManagerGrievanceResolutionIdempotencyKey() };
}
