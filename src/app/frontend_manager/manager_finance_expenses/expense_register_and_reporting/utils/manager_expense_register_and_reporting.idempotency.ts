// RESPONSIBILITY: Mints and signature-scopes RFC-4122 UUIDv4 idempotency keys for expense mutations (Rule 78).
export interface ExpenseIntentKeyRecord {
  fingerprint: string;
  key: string;
}

export function createExpenseIdempotencyKey(): string {
  return crypto.randomUUID();
}

export function getExpenseIntentIdempotencyKey(
  ref: { current: ExpenseIntentKeyRecord | null },
  payload: unknown,
): string {
  const fingerprint = JSON.stringify(payload);
  if (!ref.current || ref.current.fingerprint !== fingerprint) {
    ref.current = { fingerprint, key: createExpenseIdempotencyKey() };
  }
  return ref.current.key;
}
