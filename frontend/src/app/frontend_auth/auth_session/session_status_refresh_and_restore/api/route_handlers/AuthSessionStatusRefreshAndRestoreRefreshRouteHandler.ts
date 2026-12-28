// RESPONSIBILITY: Owns secure refresh-token renewal and HTTP-only cookie rotation without returning token material to browser JavaScript.
import { StatusCodes } from 'http-status-codes';

import { logger } from '@/lib/logger';

import { AuthBackendTransport } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/api/AuthSessionStatusRefreshAndRestoreBackendTransport';

import { AuthErrorConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreErrorConstants';

import { AuthResponseMessages } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreResponseMessages';

import { AuthServerRuntimeConfig } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreServerRuntimeConfig';

import { AuthSessionConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreSessionConstants';

import { AuthMockFixturesApi } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/mocks/fixtures/AuthSessionStatusRefreshAndRestoreMockFixturesApi';
import { AuthMockTokenConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/mocks/fixtures/AuthSessionStatusRefreshAndRestoreMockTokenConstants';

import { AuthBackendRefreshResponseSchema } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/schemas/AuthSessionStatusRefreshAndRestoreSchema';

import { AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/config/auth_session_status_refresh_and_restore.url_config';

import { AuthApiResponseUtilities } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreApiResponseUtilities';

import { AuthCookieUtilities } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreCookieUtilities';

import { AuthRequestHeaderUtilities } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreRequestHeaderUtilities';

import type { NextRequest } from 'next/server';



export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(AuthSessionConstants.COOKIES.REFRESH_TOKEN)?.value;
  if (!refreshToken) {
    return AuthApiResponseUtilities.failure(
      AuthErrorConstants.MESSAGE.SESSION_EXPIRED,
      StatusCodes.UNAUTHORIZED,
      AuthErrorConstants.NAME.UNAUTHORIZED,
      AuthErrorConstants.CODE.REFRESH_MISSING_TOKEN,
    );
  }

  // Existing URL contract permits a missing key. Never silently replace a malformed
  // caller-supplied key: doing so changes the caller's retry identity.
  const suppliedIdempotencyKey = AuthRequestHeaderUtilities.getIdempotencyKey(request);
  if (request.headers.has(AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY) && suppliedIdempotencyKey === null) {
    return AuthApiResponseUtilities.failure(
      AuthErrorConstants.MESSAGE.IDEMPOTENCY_REQUIRED,
      StatusCodes.BAD_REQUEST,
      AuthErrorConstants.NAME.VALIDATION,
      AuthErrorConstants.CODE.IDEMPOTENCY_REQUIRED,
    );
  }
  const idempotencyKey = suppliedIdempotencyKey ?? crypto.randomUUID();

  if (AuthServerRuntimeConfig.isLoginDemoEnabled() &&
      refreshToken.startsWith(`${AuthMockTokenConstants.REFRESH_PREFIX}_`)) {
    if (AuthMockFixturesApi.isRefreshIdempotencyConflict(idempotencyKey, refreshToken)) {
      return AuthApiResponseUtilities.failure(
        AuthErrorConstants.MESSAGE.IDEMPOTENCY_CONFLICT,
        StatusCodes.CONFLICT,
        AuthErrorConstants.NAME.CONFLICT,
        AuthErrorConstants.CODE.IDEMPOTENCY_CONFLICT,
      );
    }
    const refreshed = AuthMockFixturesApi.refreshSession(refreshToken, idempotencyKey);
    if (!refreshed) {
      const response = AuthApiResponseUtilities.failure(
        AuthErrorConstants.MESSAGE.SESSION_EXPIRED,
        StatusCodes.UNAUTHORIZED,
        AuthErrorConstants.NAME.UNAUTHORIZED,
        AuthErrorConstants.CODE.REFRESH_REJECTED,
      );
      AuthCookieUtilities.clearSession(response);
      return response;
    }

    const response = AuthApiResponseUtilities.success(AuthResponseMessages.REFRESH_SUCCESS, null);
    AuthCookieUtilities.refreshSession(
      response, refreshed.accessToken, refreshed.refreshToken,
      request.cookies.get(AuthSessionConstants.COOKIES.USER)?.value,
    );
    return response;
  }

  try {
    const headers = {
      [AuthSessionConstants.HEADERS.AUTHORIZATION]: `${AuthSessionConstants.AUTHORIZATION_PREFIX}${refreshToken}`,
      [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: idempotencyKey,
    };
    const { response: backendResponse, payload } = await AuthBackendTransport.post(
      AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.BACKEND_REFRESH,
      undefined,
      headers,
    );

    const parsedBackend = AuthBackendRefreshResponseSchema.safeParse(payload);

    if (!parsedBackend.success || parsedBackend.data.success !== backendResponse.ok) {
      const response = AuthApiResponseUtilities.failure(
        AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE,
        StatusCodes.BAD_GATEWAY,
        AuthErrorConstants.NAME.UPSTREAM_UNAVAILABLE,
        AuthErrorConstants.CODE.REFRESH_UPSTREAM_UNAVAILABLE,
      );
      return response;
    }

    if (!backendResponse.ok && parsedBackend.data.statusCode !== backendResponse.status) {
      const response = AuthApiResponseUtilities.failure(
        AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE,
        StatusCodes.BAD_GATEWAY,
        AuthErrorConstants.NAME.UPSTREAM_UNAVAILABLE,
        AuthErrorConstants.CODE.REFRESH_UPSTREAM_UNAVAILABLE,
      );
      return response;
    }

    if (!backendResponse.ok) {
      if (backendResponse.status === StatusCodes.BAD_REQUEST) {
        return AuthApiResponseUtilities.failure(
          AuthErrorConstants.MESSAGE.INVALID_INPUT,
          StatusCodes.BAD_REQUEST,
          AuthErrorConstants.NAME.VALIDATION,
          AuthErrorConstants.CODE.INVALID_INPUT,
          parsedBackend.data.validationErrors,
        );
      }
      if (backendResponse.status === StatusCodes.UNAUTHORIZED) {
        const response = AuthApiResponseUtilities.failure(
          AuthErrorConstants.MESSAGE.SESSION_EXPIRED,
          StatusCodes.UNAUTHORIZED,
          AuthErrorConstants.NAME.UNAUTHORIZED,
          AuthErrorConstants.CODE.REFRESH_REJECTED,
        );
        AuthCookieUtilities.clearSession(response);
        return response;
      }
      if (backendResponse.status === StatusCodes.CONFLICT) {
        return AuthApiResponseUtilities.failure(
          AuthErrorConstants.MESSAGE.IDEMPOTENCY_CONFLICT,
          StatusCodes.CONFLICT,
          AuthErrorConstants.NAME.CONFLICT,
          AuthErrorConstants.CODE.IDEMPOTENCY_CONFLICT,
        );
      }
      if (backendResponse.status === StatusCodes.TOO_MANY_REQUESTS) {
        return AuthApiResponseUtilities.failure(
          AuthErrorConstants.MESSAGE.RATE_LIMITED,
          StatusCodes.TOO_MANY_REQUESTS,
          AuthErrorConstants.NAME.TOO_MANY_REQUESTS,
          AuthErrorConstants.CODE.RATE_LIMITED,
        );
      }
      return AuthApiResponseUtilities.failure(
        AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE,
        StatusCodes.BAD_GATEWAY,
        AuthErrorConstants.NAME.UPSTREAM_UNAVAILABLE,
        AuthErrorConstants.CODE.REFRESH_UPSTREAM_UNAVAILABLE,
      );
    }

    if (!parsedBackend.data.data) {
      const response = AuthApiResponseUtilities.failure(
        AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE,
        StatusCodes.BAD_GATEWAY,
        AuthErrorConstants.NAME.UPSTREAM_UNAVAILABLE,
        AuthErrorConstants.CODE.REFRESH_UPSTREAM_UNAVAILABLE,
      );
      return response;
    }

    const response = AuthApiResponseUtilities.success(AuthResponseMessages.REFRESH_SUCCESS, null);
    if (backendResponse.headers?.get('x-cache') === 'IDEMPOTENCY_HIT') {
      response.headers.set('X-Cache', 'IDEMPOTENCY_HIT');
    }
    const newRefreshToken = parsedBackend.data.data.refreshToken ?? refreshToken;
    AuthCookieUtilities.refreshSession(
      response,
      parsedBackend.data.data.accessToken,
      newRefreshToken,
      request.cookies.get(AuthSessionConstants.COOKIES.USER)?.value,
    );
    return response;
  } catch {
    logger.error('Auth backend refresh request failed', {
      route: AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.PROXY_REFRESH,
      module: 'auth/refresh',
      timestamp: new Date().toISOString(),
    });
    return AuthApiResponseUtilities.failure(
      AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE,
      StatusCodes.BAD_GATEWAY,
      AuthErrorConstants.NAME.UPSTREAM_UNAVAILABLE,
      AuthErrorConstants.CODE.REFRESH_UPSTREAM_UNAVAILABLE,
    );
  }
}
