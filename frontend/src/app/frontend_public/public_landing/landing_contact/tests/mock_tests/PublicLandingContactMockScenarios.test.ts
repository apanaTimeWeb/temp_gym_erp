// RESPONSIBILITY: Test real MSW mock boundaries; run with host Vitest, MSW v2 and DOM/fetch setup.
import { StatusCodes } from 'http-status-codes';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { landingMockState } from '@/app/frontend_public/public_landing/landing_contact/mocks/fixtures/PublicLandingContactMockFixtures';
import { mockServer, resetMockServer, useMockScenario } from '@/app/frontend_public/public_landing/landing_contact/tests/harness/bootstrap';
import { PUBLIC_LANDING_CONTACT_API } from '@/app/frontend_public/public_landing/landing_contact/config/public_landing_contact.url_config';

const endpoint = `http://localhost${PUBLIC_LANDING_CONTACT_API.CONTACT}`;
const payload = { name: 'Member One', email: 'member@example.org', message: 'Please call me.' };
const validKey = '00000000-0000-4000-8000-000000000001';
const otherKey = '00000000-0000-4000-8000-000000000002';
const send = (key: string | null, body: unknown = payload) => fetch(endpoint, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...(key ? { 'Idempotency-Key': key } : {}) },
  body: JSON.stringify(body),
});

beforeAll(() => mockServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => resetMockServer());
afterAll(() => mockServer.close());

describe('Contact contract and mock scenarios', () => {
  it('accepts valid UUIDv4 and returns a clearly local canonical success envelope', async () => {
    const response = await send(validKey);
    expect(response.status).toBe(StatusCodes.CREATED);
    expect(response.headers.get('X-Cache')).toBeNull();
    const envelope = await response.json();
    expect(envelope).toMatchObject({ success: true, data: null });
    expect(envelope.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(landingMockState.contacts).toHaveLength(1);
  });
  it('resets mutable records and idempotency history between independent test cases', async () => {
    await send(validKey);
    expect(landingMockState.contacts).toHaveLength(1);
    resetMockServer();
    expect(landingMockState.contacts).toHaveLength(0);
    expect((await send(validKey)).status).toBe(StatusCodes.CREATED);
    expect(landingMockState.contacts).toHaveLength(1);
  });
  it('does not duplicate mutations when an accepted UUIDv4 is replayed', async () => {
    const first = await send(validKey);
    expect(first.status).toBe(StatusCodes.CREATED);
    const replay = await send(validKey);
    expect(replay.status).toBe(StatusCodes.CREATED);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');
    expect(landingMockState.contacts).toHaveLength(1);
    await send(otherKey);
    expect(landingMockState.contacts).toHaveLength(2);
  });
  it('does not silently accept a different payload under a previously accepted idempotency key', async () => {
    expect((await send(validKey)).status).toBe(StatusCodes.CREATED);
    const modified = { ...payload, name: 'A Different Intent' };
    const response = await send(validKey, modified);
    expect(response.status).toBe(StatusCodes.CONFLICT);
    expect(await response.json()).toMatchObject({ success: false, statusCode: StatusCodes.CONFLICT, errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH' });
    expect(landingMockState.contacts).toHaveLength(1);
    const replay = await send(validKey);
    expect(replay.status).toBe(StatusCodes.CREATED); // Valid exact replay remains idempotent.
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');
    expect(landingMockState.contacts).toHaveLength(1);
  });
  it('rejects missing and malformed UUIDv4 keys with explicit error envelopes', async () => {
    for (const key of [null, 'nonsense', '00000000-0000-1000-8000-000000000001']) {
      const response = await send(key);
      const envelope = await response.json();
      expect(response.status).toBe(StatusCodes.BAD_REQUEST);
      expect(envelope).toMatchObject({ success: false, statusCode: StatusCodes.BAD_REQUEST, data: null });
      expect(envelope.errorCode).toMatch(/^IDEMPOTENCY\.KEY\.(REQUIRED|INVALID)$/);
      expect(envelope.requestId).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    }
    expect(landingMockState.contacts).toHaveLength(0);
  });
  it('validates payloads and returns normalized 400 without mutating', async () => {
    const response = await send(validKey, {});
    expect(response.status).toBe(StatusCodes.BAD_REQUEST);
    expect(await response.json()).toMatchObject({ success: false, errorCode: 'VALIDATION.DTO.FAILED', statusCode: StatusCodes.BAD_REQUEST });
    expect(landingMockState.contacts).toHaveLength(0);
  });
  it('EMPTY starts without records but accepts a valid user action', async () => {
    useMockScenario('EMPTY');
    expect(landingMockState.contacts).toHaveLength(0);
    expect((await send(validKey)).status).toBe(StatusCodes.CREATED);
    expect(landingMockState.contacts).toHaveLength(1);
  });
  it('SERVER_500 gives an error envelope and does not mutate', async () => {
    useMockScenario('SERVER_500');
    const response = await send(validKey);
    expect(response.status).toBe(StatusCodes.INTERNAL_SERVER_ERROR);
    expect(await response.json()).toMatchObject({ success: false, errorCode: 'INTERNAL_SERVER_ERROR', statusCode: StatusCodes.INTERNAL_SERVER_ERROR });
    expect(landingMockState.contacts).toHaveLength(0);
  });
  it('UNAUTHORIZED gives an error envelope and does not mutate', async () => {
    useMockScenario('UNAUTHORIZED');
    const response = await send(validKey);
    expect(response.status).toBe(StatusCodes.UNAUTHORIZED);
    expect(await response.json()).toMatchObject({ success: false, errorCode: 'UNAUTHORIZED', statusCode: StatusCodes.UNAUTHORIZED });
    expect(landingMockState.contacts).toHaveLength(0);
  });
  it('TIMEOUT is selectable; host integration must abort the pending request', () => {
    useMockScenario('TIMEOUT');
    // A full timeout integration check requires the host fetch-abort policy; the mock delays 15 seconds.
    expect(landingMockState.contacts).toHaveLength(0);
  });
});
