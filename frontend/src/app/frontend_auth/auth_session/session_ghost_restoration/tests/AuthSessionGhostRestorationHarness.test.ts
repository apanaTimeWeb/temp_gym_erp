// RESPONSIBILITY: Prove the standalone Ghost restoration harness drives real cookie-only route behavior.
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it } from 'vitest';
import { AuthSessionConstants } from '@/app/frontend_auth/auth_session/session_ghost_restoration/constants/AuthSessionGhostRestorationSessionConstants';
import { runGhostRestoreScenario } from '@/app/frontend_auth/auth_session/session_ghost_restoration/tests/harness/bootstrap';

describe('Standalone Ghost Restoration harness', () => {
  it('returns unauthorized without an original stashed session', async () => {
    const response = await runGhostRestoreScenario('missing-original');
    expect(response.status).toBe(StatusCodes.UNAUTHORIZED);
    expect((await response.json()).data).toBeNull();
  });
  it('restores and clears the original-session cookies from fixture inputs', async () => {
    const response = await runGhostRestoreScenario('original-present');
    expect(response.status).toBe(StatusCodes.OK);
    expect(response.cookies.get(AuthSessionConstants.COOKIES.ACCESS_TOKEN)?.value).toBe('test-original-access');
    expect(response.cookies.get(AuthSessionConstants.COOKIES.GHOST_ORIGINAL_ACCESS_TOKEN)?.value).toBe('');
  });
  it('rejects a request missing a UUIDv4 key', async () => {
    const response = await runGhostRestoreScenario('original-present', { idempotencyKey: null });
    expect(response.status).toBe(StatusCodes.BAD_REQUEST);
    expect(response.headers.get('set-cookie')).toBeNull();
  });
  it('rejects a malformed non-UUIDv4 key and supports the legacy alias route', async () => {
    const invalid = await runGhostRestoreScenario('original-present', { idempotencyKey: 'not-a-uuid-v4' });
    expect(invalid.status).toBe(StatusCodes.BAD_REQUEST);
    const alias = await runGhostRestoreScenario('original-present', { alias: true });
    expect(alias.status).toBe(StatusCodes.OK);
    expect(alias.cookies.get(AuthSessionConstants.COOKIES.GHOST_ORIGINAL_REFRESH_TOKEN)?.value).toBe('');
  });
  it('does not copy malformed stashed user JSON into the restored active user cookie', async () => {
    const { NextRequest } = await import('next/server');
    const { POST } = await import('@/app/frontend_auth/auth_session/session_ghost_restoration/api/route_handlers/AuthSessionGhostRestorationExitGhostLoginRouteHandler');
    const req = new NextRequest('http://localhost:3000/frontend_auth/auth/exit_ghost_login', {
      method: 'POST',
      headers: {
        [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: crypto.randomUUID(),
        cookie: `${AuthSessionConstants.COOKIES.GHOST_ORIGINAL_ACCESS_TOKEN}=a; ${AuthSessionConstants.COOKIES.GHOST_ORIGINAL_REFRESH_TOKEN}=r; ${AuthSessionConstants.COOKIES.GHOST_ORIGINAL_USER}=%E0%A4%A`,
      },
    });
    const res = await POST(req);
    expect(res.status).toBe(StatusCodes.OK);
    expect(res.cookies.get(AuthSessionConstants.COOKIES.USER)?.value).toBe('');
    expect(res.cookies.get(AuthSessionConstants.COOKIES.GHOST_ORIGINAL_USER)?.value).toBe('');
  });
});
