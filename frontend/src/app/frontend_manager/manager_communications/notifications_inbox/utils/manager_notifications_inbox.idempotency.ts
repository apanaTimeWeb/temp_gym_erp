// RESPONSIBILITY: Generates RFC UUIDv4 idempotency keys once per confirmed user intent for notification mutations.
export function createNotificationsIdempotencyKey(): string {
  if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
    throw new Error('UUIDv4 idempotency-key generation is unavailable in this runtime.');
  }
  return crypto.randomUUID();
}
