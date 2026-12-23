// RESPONSIBILITY: Unit tests verifying UUIDv4 validation and deterministic idempotency payload hashing (Rules 101 & 103).
// FLOW: Candidate UUIDs & payloads -> uuid.utils -> verifies RFC-4122 v4 guard & order-independent SHA-256 digest.

import { computePayloadHash, generateUuidV4, isUuidV4 } from '@/core/utils/uuid.utils';

describe('uuid.utils', () => {
  it('accepts generated UUIDv4 values and rejects non-v4 or malformed IDs', () => {
    expect(isUuidV4(generateUuidV4())).toBe(true);
    expect(isUuidV4('550e8400-e29b-11d4-a716-446655440000')).toBe(false); // v1
    expect(isUuidV4('550e8400-e29b-41d4-0716-446655440000')).toBe(false); // wrong variant
    expect(isUuidV4('not-a-uuid')).toBe(false);
  });

  it('produces identical SHA-256 hashes regardless of object key insertion order', () => {
    const h1 = computePayloadHash({ b: 2, a: { y: true, x: 1 } });
    const h2 = computePayloadHash({ a: { x: 1, y: true }, b: 2 });
    const h3 = computePayloadHash({ a: { x: 2, y: true }, b: 2 });

    expect(h1).toBe(h2);
    expect(h1).not.toBe(h3);
    expect(h1).toHaveLength(64);
  });
});
