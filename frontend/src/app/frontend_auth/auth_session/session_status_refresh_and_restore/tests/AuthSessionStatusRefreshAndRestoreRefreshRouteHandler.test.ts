// RESPONSIBILITY: Regression tests verifying RefreshRouteHandler parity with NestJS POST /api/v1/auth/refresh (400/401/409/429 & X-Cache replay header).

import { StatusCodes } from 'http-status-codes';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { backendPostMock } = vi.hoisted(() => ({ backendPostMock: vi.fn() }));

vi.mock('@/app/frontend_auth/auth_session/session_status_refresh_and_restore/api/AuthSessionStatusRefreshAndRestoreBackendTransport', () => ({
  AuthBackendTransport: { post: backendPostMock },
}));

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { POST } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/api/route_handlers/AuthSessionStatusRefreshAndRestoreRefreshRouteHandler';
import { AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/config/auth_session_status_refresh_and_restore.url_config';
import { AuthErrorConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreErrorConstants';
import { AuthSessionConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreSessionConstants';

function buildRequest(key = crypto.randomUUID()): NextRequest {
  return new NextRequest('http://localhost:3000/frontend_auth/auth/refresh', {
    method: 'POST',
    headers: {
      cookie: `${AuthSessionConstants.COOKIES.REFRESH_TOKEN}=old-refresh-token`,
      [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: key,
    },
  });
}

describe('AuthSessionStatusRefreshAndRestoreRefreshRouteHandler (NestJS parity)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('AUTH_DEMO_MODE', 'false');
  });

  it('calls /api/v1/auth/refresh, rotates HttpOnly cookies, hides raw tokens, and forwards X-Cache replay header', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.OK, headers: { 'x-cache': 'IDEMPOTENCY_HIT' } }),
      payload: {
        success: true,
        message: 'Request completed successfully.',
        data: { accessToken: 'new-access-jwt', refreshToken: 'new-refresh-jwt' },
      },
    });
    const key = crypto.randomUUID();
    const res = await POST(buildRequest(key));
    expect(AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.BACKEND_REFRESH).toBe('/api/v1/auth/refresh');
    expect(AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.BACKEND_ME).toBe('/api/v1/auth/me');
    expect(backendPostMock).toHaveBeenCalledWith(
      '/api/v1/auth/refresh',
      undefined,
      {
        [AuthSessionConstants.HEADERS.AUTHORIZATION]: 'Bearer old-refresh-token',
        [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: key,
      },
    );
    expect(res.status).toBe(StatusCodes.OK);
    expect(res.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');
    expect(res.cookies.get(AuthSessionConstants.COOKIES.ACCESS_TOKEN)?.httpOnly).toBe(true);
    expect(res.cookies.get(AuthSessionConstants.COOKIES.REFRESH_TOKEN)?.value).toBe('new-refresh-jwt');
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain('new-access-jwt');
    expect(text).not.toContain('new-refresh-jwt');
  });

  it('preserves 400 validationErrors without clearing active session cookies', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.BAD_REQUEST }),
      payload: {
        success: false,
        message: 'Validation failed.',
        data: null,
        error: 'VALIDATION_ERROR',
        errorCode: 'VALIDATION.DTO.FAILED',
        statusCode: StatusCodes.BAD_REQUEST,
        validationErrors: [{ field: 'refreshToken', message: 'invalid' }],
      },
    });
    const res = await POST(buildRequest());
    expect(res.status).toBe(StatusCodes.BAD_REQUEST);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(await res.json()).toMatchObject({
      success: false,
      errorCode: AuthErrorConstants.CODE.INVALID_INPUT,
      validationErrors: [{ field: 'refreshToken', message: 'invalid' }],
    });
  });

  it('clears session cookies on 401 REFRESH_REJECTED', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.UNAUTHORIZED }),
      payload: {
        success: false,
        message: 'Rejected.',
        data: null,
        error: 'UNAUTHORIZED',
        errorCode: AuthErrorConstants.CODE.REFRESH_REJECTED,
        statusCode: StatusCodes.UNAUTHORIZED,
      },
    });
    const res = await POST(buildRequest());
    expect(res.status).toBe(StatusCodes.UNAUTHORIZED);
    expect(res.headers.get('set-cookie')).toContain(`${AuthSessionConstants.COOKIES.ACCESS_TOKEN}=`);
  });

  it('preserves 409 IDEMPOTENCY_CONFLICT without swallowing into 502 or clearing cookies', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.CONFLICT }),
      payload: {
        success: false,
        message: 'Conflict.',
        data: null,
        error: 'CONFLICT',
        errorCode: 'IDEMPOTENCY.KEY.PAYLOAD_MISMATCH',
        statusCode: StatusCodes.CONFLICT,
      },
    });
    const res = await POST(buildRequest());
    expect(res.status).toBe(StatusCodes.CONFLICT);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(await res.json()).toMatchObject({
      success: false,
      errorCode: AuthErrorConstants.CODE.IDEMPOTENCY_CONFLICT,
    });
  });

  it('preserves 429 RATE_LIMITED without swallowing into 502 or clearing cookies', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.TOO_MANY_REQUESTS }),
      payload: {
        success: false,
        message: 'Rate limited.',
        data: null,
        error: 'TOO_MANY_REQUESTS',
        errorCode: AuthErrorConstants.CODE.RATE_LIMITED,
        statusCode: StatusCodes.TOO_MANY_REQUESTS,
      },
    });
    const res = await POST(buildRequest());
    expect(res.status).toBe(StatusCodes.TOO_MANY_REQUESTS);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(await res.json()).toMatchObject({
      success: false,
      errorCode: AuthErrorConstants.CODE.RATE_LIMITED,
    });
  });
});
