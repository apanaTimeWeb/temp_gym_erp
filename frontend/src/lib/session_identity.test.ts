import { afterEach, describe, expect, it, vi } from 'vitest';

import { getUser, getVerifiedSessionUser } from '@/lib/session_identity';

const VALID_REQUEST_ID = '11111111-1111-4111-8111-111111111111';

describe('session_identity', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('keeps legacy synchronous getUser() returning null', () => {
    expect(getUser()).toBeNull();
  });

  it('parses MEMBER role, trims and bounds availableContexts, and rejects wildcard permissions', async () => {
    const oversizedContexts = Array.from({ length: 60 }, (_, idx) => ({
      gymId: ` g-${idx} `,
      gymName: ` Gym ${idx} `,
      branchId: ` b-${idx} `,
      branchName: ` Branch ${idx} `,
      role: 'MEMBER',
      isPrimary: idx === 0,
    }));
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          message: 'ok',
          requestId: VALID_REQUEST_ID,
          data: {
            authenticated: true,
            user: {
              id: 'user-1',
              name: 'Aarav',
              email: 'aarav@gym.test',
              role: 'MEMBER',
              tenantId: 'tenant-1',
              availableContexts: oversizedContexts,
              permissions: ['members.view', 'admin.*'],
            },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const user = await getVerifiedSessionUser();
    expect(user?.role).toBe('MEMBER');
    expect(user?.permissions).toBeUndefined();
    expect(user?.availableContexts).toHaveLength(50);
    expect(user?.availableContexts?.[0]).toEqual({
      gymId: 'g-0',
      gymName: 'Gym 0',
      branchId: 'b-0',
      branchName: 'Branch 0',
      role: 'MEMBER',
      isPrimary: true,
    });
  });

  it('returns null on invalid requestId, non-JSON response, or aborted signal', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          message: 'ok',
          requestId: 'not-a-uuid',
          data: {
            authenticated: true,
            user: { id: 'u1', name: 'Test', email: 'a@b.test', role: 'ADMIN' },
          },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    expect(await getVerifiedSessionUser()).toBeNull();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('<html>502</html>', { status: 200, headers: { 'content-type': 'text/html' } }),
    );
    expect(await getVerifiedSessionUser()).toBeNull();

    const ac = new AbortController();
    ac.abort();
    expect(await getVerifiedSessionUser(ac.signal)).toBeNull();
  });
});
