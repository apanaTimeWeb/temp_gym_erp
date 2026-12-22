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
});
