// RESPONSIBILITY: Regression tests verifying SessionRouteHandler parity with NestJS POST /api/v1/auth/login (400/401/403/409/429 & replay header).

import { StatusCodes } from 'http-status-codes';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { backendPostMock } = vi.hoisted(() => ({ backendPostMock: vi.fn() }));

vi.mock('@/app/frontend_auth/auth_login/login_credentials_and_demo_access/api/AuthLoginCredentialsAndDemoAccessBackendTransport', () => ({
  AuthBackendTransport: { post: backendPostMock },
}));

vi.mock('@/lib/logger', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() },
}));

import { POST } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/api/route_handlers/AuthLoginCredentialsAndDemoAccessSessionRouteHandler';
import { AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_API } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/config/auth_login_credentials_and_demo_access.url_config';
import { AuthLoginErrorConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessServerConstants';
import { AuthLoginErrorMessageUtilities } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/utils/AuthLoginCredentialsAndDemoAccessLoginErrorMessageUtilities';
import { AuthApiError } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/api/AuthLoginCredentialsAndDemoAccessApiError';

function buildRequest(body: unknown, key = crypto.randomUUID()): NextRequest {
  return new NextRequest('http://localhost:3000/frontend_auth/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify(body),
  });
}

describe('AuthLoginCredentialsAndDemoAccessSessionRouteHandler (NestJS parity)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('AUTH_DEMO_MODE', 'false');
  });

  it('calls /api/v1/auth/login, sets HttpOnly cookies, hides tokens from JSON, and forwards X-Cache replay header', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.OK, headers: { 'x-cache': 'IDEMPOTENCY_HIT' } }),
      payload: {
        success: true,
        message: 'Request completed successfully.',
        requestId: crypto.randomUUID(),
        data: {
          accessToken: 'jwt-access-secret',
          refreshToken: 'jwt-refresh-secret',
          user: { id: 'u1', name: 'Admin', email: 'admin@gymerp.com', role: 'ADMIN', tenantId: 'g1' },
        },
      },
    });
    const key = crypto.randomUUID();
    const res = await POST(buildRequest({ email: 'admin@gymerp.com', password: 'Password123' }, key));
    expect(backendPostMock).toHaveBeenCalledWith(
      '/api/v1/auth/login',
      { email: 'admin@gymerp.com', password: 'Password123' },
      { 'Idempotency-Key': key },
    );
    expect(AUTH_LOGIN_CREDENTIALS_AND_DEMO_ACCESS_API.BACKEND_LOGIN).toBe('/api/v1/auth/login');
    expect(res.status).toBe(StatusCodes.OK);
    expect(res.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');
    expect(res.cookies.get('gymsmart_token')?.httpOnly).toBe(true);
    expect(res.cookies.get('gymsmart_refresh_token')?.httpOnly).toBe(true);
    const json = await res.json();
    expect(JSON.stringify(json)).not.toContain('jwt-access-secret');
    expect(JSON.stringify(json)).not.toContain('jwt-refresh-secret');
  });

  it('preserves 400 validationErrors from NestJS ValidationExceptionFilter', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.BAD_REQUEST }),
      payload: {
        success: false,
        message: 'Validation failed.',
        data: null,
        error: 'VALIDATION_ERROR',
        errorCode: 'VALIDATION.DTO.FAILED',
        statusCode: StatusCodes.BAD_REQUEST,
        validationErrors: [{ field: 'email', message: 'email must be an email' }],
      },
    });
    const res = await POST(buildRequest({ email: 'admin@gymerp.com', password: 'Password123' }));
    expect(res.status).toBe(StatusCodes.BAD_REQUEST);
    expect(await res.json()).toMatchObject({
      success: false,
      errorCode: AuthLoginErrorConstants.CODE.INVALID_INPUT,
      validationErrors: [{ field: 'email', message: 'email must be an email' }],
    });
  });

  it('preserves 403 AUTH.LOGIN.ACCOUNT_INACTIVE instead of mislabeling as wrong password', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.FORBIDDEN }),
      payload: {
        success: false,
        message: 'Inactive account.',
        data: null,
        error: 'FORBIDDEN',
        errorCode: AuthLoginErrorConstants.CODE.ACCOUNT_INACTIVE,
        statusCode: StatusCodes.FORBIDDEN,
      },
    });
    const res = await POST(buildRequest({ email: 'admin@gymerp.com', password: 'Password123' }));
    expect(res.status).toBe(StatusCodes.FORBIDDEN);
    expect(await res.json()).toMatchObject({
      success: false,
      errorCode: AuthLoginErrorConstants.CODE.ACCOUNT_INACTIVE,
      message: AuthLoginErrorConstants.MESSAGE.ACCOUNT_INACTIVE,
    });
  });

  it('preserves 409 IDEMPOTENCY_CONFLICT instead of swallowing into 502', async () => {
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
    const res = await POST(buildRequest({ email: 'admin@gymerp.com', password: 'Password123' }));
    expect(res.status).toBe(StatusCodes.CONFLICT);
    expect(await res.json()).toMatchObject({
      success: false,
      errorCode: AuthLoginErrorConstants.CODE.IDEMPOTENCY_CONFLICT,
    });
  });

  it('preserves 429 AUTH.ACCOUNT.LOCKED and maps safe message in UI error helper', async () => {
    backendPostMock.mockResolvedValueOnce({
      response: new Response(null, { status: StatusCodes.TOO_MANY_REQUESTS }),
      payload: {
        success: false,
        message: 'Locked.',
        data: null,
        error: 'TOO_MANY_REQUESTS',
        errorCode: AuthLoginErrorConstants.CODE.ACCOUNT_LOCKED,
        statusCode: StatusCodes.TOO_MANY_REQUESTS,
      },
    });
    const res = await POST(buildRequest({ email: 'admin@gymerp.com', password: 'Password123' }));
    expect(res.status).toBe(StatusCodes.TOO_MANY_REQUESTS);
    expect(await res.json()).toMatchObject({
      success: false,
      errorCode: AuthLoginErrorConstants.CODE.ACCOUNT_LOCKED,
      message: AuthLoginErrorConstants.MESSAGE.ACCOUNT_LOCKED,
    });
    expect(
      AuthLoginErrorMessageUtilities.getSafeMessage(
        new AuthApiError('internal', AuthLoginErrorConstants.CODE.ACCOUNT_LOCKED),
        (k) => `translated:${k}`,
      ),
    ).toBe('translated:ERRORS.ACCOUNT_LOCKED');
  });
});
