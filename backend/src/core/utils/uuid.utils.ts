// RESPONSIBILITY: Provides UUIDv4 generation, validation, and deterministic SHA-256 payload hashing (Rules 14 & 103).
// FLOW: Middleware & IdempotencyService -> UUIDv4 validation / canonical payload hash for replay conflict detection.

import { createHash, randomUUID } from 'node:crypto';

/** Strict RFC-4122 UUIDv4 regex matching frontend Auth/Public idempotency checks. */
const UUID_V4_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Generates a cryptographically strong RFC-4122 UUIDv4 identifier.
 */
export function generateUuidV4(): string {
  return randomUUID();
}

/**
 * Verifies whether a candidate string is a strictly valid UUIDv4.
 *
 * @param value - Header or identifier value to test.
 * @returns True strictly when value matches RFC-4122 UUIDv4 syntax.
 */
export function isUuidV4(value: string): boolean {
  return UUID_V4_PATTERN.test(value.trim());
}

/**
 * Recursively sorts object keys for deterministic JSON serialization independent of property insertion order.
 *
 * @param value - Arbitrary JSON-compatible payload value.
 * @returns Canonical key-sorted structure.
 */
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => canonicalize(item));
  }
  if (typeof value === 'object' && value !== null) {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort()) {
      sorted[key] = canonicalize(record[key]);
    }
    return sorted;
  }
  return value;
}

/**
 * Computes a deterministic SHA-256 hex digest of a request payload for Rule 103 idempotency conflict detection.
 *
 * @param payload - Parsed request body object or primitive.
 * @returns 64-character lowercase SHA-256 hexadecimal digest.
 */
export function computePayloadHash(payload: unknown): string {
  const serialized = JSON.stringify(canonicalize(payload ?? null));
  return createHash('sha256').update(serialized, 'utf8').digest('hex');
}
