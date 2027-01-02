// RESPONSIBILITY: Same-origin BFF handler switching active gym/branch context and rotating HttpOnly cookies cleanly.
import { StatusCodes } from 'http-status-codes';

import { AuthBackendTransport } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/api/AuthSessionStatusRefreshAndRestoreBackendTransport';
import { AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/config/auth_session_status_refresh_and_restore.url_config';
import { AuthErrorConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreErrorConstants';
import { AuthSessionConstants } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/constants/AuthSessionStatusRefreshAndRestoreSessionConstants';
import {
  AuthBackendSwitchContextDataSchema,
  AuthSwitchContextRequestSchema,
} from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/schemas/AuthSessionStatusRefreshAndRestoreSchema';
import { AuthApiResponseUtilities } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreApiResponseUtilities';
import { AuthCookieUtilities } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreCookieUtilities';
import { AuthRequestHeaderUtilities } from '@/app/frontend_auth/auth_session/session_status_refresh_and_restore/utils/AuthSessionStatusRefreshAndRestoreRequestHeaderUtilities';

import type { NextRequest } from 'next/server';

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get(AuthSessionConstants.COOKIES.ACCESS_TOKEN)?.value;
  if (!accessToken) {
    return AuthApiResponseUtilities.failure(
      AuthErrorConstants.MESSAGE.SESSION_EXPIRED,
      StatusCodes.UNAUTHORIZED,
      AuthErrorConstants.NAME.UNAUTHORIZED,
      'AUTH.TOKEN.MISSING',
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return AuthApiResponseUtilities.failure(
      'Invalid request body.',
      StatusCodes.BAD_REQUEST,
      AuthErrorConstants.NAME.VALIDATION,
      'AUTH.CONTEXT.INVALID_REQUEST',
    );
  }

  const parsedBody = AuthSwitchContextRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    return AuthApiResponseUtilities.failure(
      'Target gymId or branchId is required.',
      StatusCodes.BAD_REQUEST,
      AuthErrorConstants.NAME.VALIDATION,
      'AUTH.CONTEXT.INVALID_REQUEST',
    );
  }

  const idempotencyKey =
    AuthRequestHeaderUtilities.getIdempotencyKey(request) ?? crypto.randomUUID();

  try {
    const { response: backendResponse, payload } = await AuthBackendTransport.post(
      AUTH_SESSION_STATUS_REFRESH_AND_RESTORE_API.BACKEND_SWITCH_CONTEXT,
      parsedBody.data,
      {
        [AuthSessionConstants.HEADERS.AUTHORIZATION]: `${AuthSessionConstants.AUTHORIZATION_PREFIX}${accessToken}`,
        [AuthSessionConstants.HEADERS.IDEMPOTENCY_KEY]: idempotencyKey,
      },
    );

    const envelope = payload as { success?: boolean; message?: string; data?: unknown; errorCode?: string; statusCode?: number };
    if (!backendResponse.ok || !envelope?.success) {
      return AuthApiResponseUtilities.failure(
        envelope?.message || 'Unable to switch branch or gym context.',
        backendResponse.status || StatusCodes.BAD_GATEWAY,
        AuthErrorConstants.NAME.UNAUTHORIZED,
        envelope?.errorCode || 'AUTH.CONTEXT.FORBIDDEN',
      );
    }

    const parsedData = AuthBackendSwitchContextDataSchema.safeParse(envelope.data);
    if (!parsedData.success) {
      return AuthApiResponseUtilities.failure(
        AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE,
        StatusCodes.BAD_GATEWAY,
        AuthErrorConstants.NAME.UPSTREAM_UNAVAILABLE,
        'AUTH.CONTEXT.INVALID_RESPONSE',
      );
    }

    const response = AuthApiResponseUtilities.success('Context switched successfully.', {
      user: parsedData.data.user,
    });
    AuthCookieUtilities.setSession(
      response,
      parsedData.data.accessToken,
      parsedData.data.refreshToken,
      parsedData.data.user,
    );
    return response;
  } catch {
    return AuthApiResponseUtilities.failure(
      AuthErrorConstants.MESSAGE.UPSTREAM_UNAVAILABLE,
      StatusCodes.BAD_GATEWAY,
      AuthErrorConstants.NAME.UPSTREAM_UNAVAILABLE,
      'AUTH.CONTEXT.UPSTREAM_UNAVAILABLE',
    );
  }
}
