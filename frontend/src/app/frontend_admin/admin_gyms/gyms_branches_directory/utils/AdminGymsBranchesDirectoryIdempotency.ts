// RESPONSIBILITY: Generates client-side UUIDv4 idempotency keys once per mutating user intent (Rule 103).
// DATA FLOW: Form/Modal submit intent ref → createBranchIdempotencyKey() → Idempotency-Key HTTP header.

/** Generates a UUIDv4 string using Web Crypto API for safe mutation retries. */
export function createBranchIdempotencyKey(): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const rand = Math.floor(Math.random() * 16);
    const val = ch === 'x' ? rand : (rand & 0x3) | 0x8;
    return val.toString(16);
  });
}
