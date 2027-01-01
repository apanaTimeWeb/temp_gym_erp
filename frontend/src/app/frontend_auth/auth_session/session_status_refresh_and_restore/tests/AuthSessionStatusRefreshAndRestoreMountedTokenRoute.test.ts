// Verifies the actual historical route registration and sanitized session response.
import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GET } from '@/app/frontend_auth/auth/token/route';
import { AuthSessionServerUtilities } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreSessionServerUtilities';
import { AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/config/auth_session_status_refresh_and_restore.url_config';

vi.mock('@/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreSessionServerUtilities', () => ({
  AuthSessionServerUtilities: { resolveUser: vi.fn() },
}));

afterEach(() => vi.clearAllMocks());

describe('mounted session status route', () => {
  it('returns unauthenticated status without identity when no cookie is present', async () => {
    vi.mocked(AuthSessionServerUtilities.resolveUser).mockResolvedValueOnce(null);
    const res = await GET(new NextRequest('http://localhost' + AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.PROXY_TOKEN));
    expect(AuthSessionServerUtilities.resolveUser).toHaveBeenCalledWith(undefined);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(await res.json()).toMatchObject({ success: true, data: { authenticated: false, user: null } });
  });

  it('returns only the documented server-resolved identity fields, without token material', async () => {
    const user = { id: 'u1', name: 'Test User', email: 'user@example.test', role: 'ADMIN' as const };
    vi.mocked(AuthSessionServerUtilities.resolveUser).mockResolvedValueOnce(user);
    const request = new NextRequest('http://localhost' + AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.PROXY_TOKEN, {
      headers: { cookie: 'gymsmart_token=fixture-access-token' },
    });
    const res = await GET(request);
    expect(AuthSessionServerUtilities.resolveUser).toHaveBeenCalledWith('fixture-access-token');
    const payload = await res.json();
    expect(payload.data).toEqual({ authenticated: true, user });
    expect(JSON.stringify(payload)).not.toContain('fixture-access-token');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });
});
