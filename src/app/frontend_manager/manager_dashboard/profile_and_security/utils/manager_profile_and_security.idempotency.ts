// RESPONSIBILITY: Mints and signature-scopes RFC-4122 UUIDv4 idempotency keys for profile and password mutations (Rule 78).
export interface ProfileIntentKeyRecord {
  signature: string;
  key: string;
}

export function createProfileAndSecurityIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function getProfileIntentIdempotencyKey(
  ref: { current: ProfileIntentKeyRecord | null },
  payload: unknown,
): string {
  const signature = JSON.stringify(payload);
  if (!ref.current || ref.current.signature !== signature) {
    ref.current = { signature, key: createProfileAndSecurityIdempotencyKey() };
  }
  return ref.current.key;
}
