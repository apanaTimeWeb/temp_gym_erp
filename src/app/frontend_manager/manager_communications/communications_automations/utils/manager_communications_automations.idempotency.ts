// RESPONSIBILITY: Module-local UUIDv4 idempotency-key generator for communications_automations mutations (Rule 83).

/** Generates a pure RFC UUIDv4 idempotency key exactly once per confirmed user intent. */
export function createManagerCommunicationsAutomationsIdempotencyKey(): string {
  if (typeof crypto === 'undefined' || typeof crypto.randomUUID !== 'function') {
    throw new Error('Idempotency-key generation is unavailable in this runtime.');
  }
  return crypto.randomUUID();
}
