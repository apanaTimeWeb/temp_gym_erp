// RESPONSIBILITY: Verify logout forwards verified retry identity and still clears local cookies on failure.
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from '@/app/frontend_auth/auth_logout/logout_session_termination/api/route_handlers/AuthLogoutSessionTerminationRouteHandler';
import { AuthBackendTransport } from '@/app/frontend_auth/auth_logout/logout_session_termination/api/AuthLogoutSessionTerminationBackendTransport';
import { AUTH_LOGOUT_SESSION_TERMINATION_API } from '@/app/frontend_auth/auth_logout/logout_session_termination/config/auth_logout_session_termination.url_config';
import { AuthSessionConstants } from '@/app/frontend_auth/auth_logout/logout_session_termination/constants/AuthLogoutSessionTerminationSessionConstants';

vi.mock('@/app/frontend_auth/auth_logout/logout_session_termination/api/AuthLogoutSessionTerminationBackendTransport', () => ({
  AuthBackendTransport: { post: vi.fn() },
}));
vi.mock('@/server/auth-demo/AuthDemoSessionService', () => ({
  AuthDemoSessionService: { revokeSession: vi.fn() },
}));
vi.mock('@/lib/logger', () => ({ logger: { error: vi.fn() } }));

const makeRequest = (key?: string) => new NextRequest(new URL(AUTH_LOGOUT_SESSION_TERMINATION_API.PROXY_LOGOUT, 'http://localhost:3000'), {
  method: 'POST',
  headers: {
    cookie: `${AuthSessionConstants.COOKIES.ACCESS_TOKEN}=access-token`,
    ...(key === undefined ? {} : { [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: key }),
  },
});

describe('Logout idempotency compatibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(AuthBackendTransport.post).mockResolvedValue({
      response: new Response(JSON.stringify({ success: true, data: null, message: 'OK' }), { status: StatusCodes.OK }),
      payload: { success: true, data: null, message: 'OK' },
    });
  });

  it('forwards a supplied UUIDv4 unmodified to /api/v1/auth/logout while clearing cookies', async () => {
    const key = 'f89e255d-7156-480a-bd87-fac70a529e2e';
    const result = await POST(makeRequest(key));
    expect(result.status).toBe(StatusCodes.OK);
    expect(AUTH_LOGOUT_SESSION_TERMINATION_API.BACKEND_LOGOUT).toBe('/api/v1/auth/logout');
    expect(AuthBackendTransport.post).toHaveBeenCalledWith(
      '/api/v1/auth/logout', undefined,
      expect.objectContaining({ [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: key }),
    );
    expect(result.headers.get('set-cookie')).toContain(`${AuthSessionConstants.COOKIES.ACCESS_TOKEN}=`);
  });

  it('uses a UUIDv4 fallback for a legacy missing header without preventing logout', async () => {
    const result = await POST(makeRequest());
    expect(result.status).toBe(StatusCodes.OK);
    const headers = vi.mocked(AuthBackendTransport.post).mock.calls[0]?.[2];
    expect(headers?.[AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
    expect(result.headers.get('set-cookie')).toContain(`${AuthSessionConstants.COOKIES.ACCESS_TOKEN}=`);
  });

  it('revokes upstream via refreshToken body when only the refresh cookie is present and forwards X-Cache replay header', async () => {
    const key = 'a89e255d-7156-480a-bd87-fac70a529e2e';
    vi.mocked(AuthBackendTransport.post).mockResolvedValueOnce({
      response: new Response(JSON.stringify({ success: true, data: null, message: 'OK' }), {
        status: StatusCodes.OK,
        headers: { 'x-cache': 'IDEMPOTENCY_HIT' },
      }),
      payload: { success: true, data: null, message: 'OK' },
    });
    const req = new NextRequest(new URL(AUTH_LOGOUT_SESSION_TERMINATION_API.PROXY_LOGOUT, 'http://localhost:3000'), {
      method: 'POST',
      headers: {
        cookie: `${AuthSessionConstants.COOKIES.REFRESH_TOKEN}=valid-refresh-token-123456`,
        [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: key,
      },
    });
    const result = await POST(req);
    expect(result.status).toBe(StatusCodes.OK);
    expect(result.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');
    expect(AuthBackendTransport.post).toHaveBeenCalledWith(
      '/api/v1/auth/logout',
      { refreshToken: 'valid-refresh-token-123456' },
      { [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: key },
    );
  });

  it('skips upstream call for malformed short refresh cookies without access token while still clearing cookies', async () => {
    const req = new NextRequest(new URL(AUTH_LOGOUT_SESSION_TERMINATION_API.PROXY_LOGOUT, 'http://localhost:3000'), {
      method: 'POST',
      headers: {
        cookie: `${AuthSessionConstants.COOKIES.REFRESH_TOKEN}=short`,
      },
    });
    const result = await POST(req);
    expect(result.status).toBe(StatusCodes.OK);
    expect(AuthBackendTransport.post).not.toHaveBeenCalled();
    expect(result.headers.get('set-cookie')).toContain(`${AuthSessionConstants.COOKIES.REFRESH_TOKEN}=`);
  });
});
