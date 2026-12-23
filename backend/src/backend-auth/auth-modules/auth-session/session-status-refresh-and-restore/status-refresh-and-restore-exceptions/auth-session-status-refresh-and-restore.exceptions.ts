// RESPONSIBILITY: Declares typed custom exceptions for session refresh, reuse detection, and retired endpoints (Rules 6, 9, 52, 64).
// FLOW: Session services/controllers -> throw typed HttpException -> ValidationExceptionFilter emits ApiFailure.

import { GoneException, HttpStatus, UnauthorizedException } from '@nestjs/common';

import { AUTH_SESSION_ERROR_CODES } from '@/backend-auth/auth-modules/auth-session/session-status-refresh-and-restore/status-refresh-and-restore-constants/auth-session-status-refresh-and-restore.constants';

/** Thrown when refresh token is absent, expired, revoked, or reused after rotation (Rule 52). */
export class AuthSessionRefreshRejectedException extends UnauthorizedException {
  constructor(
    code: string = AUTH_SESSION_ERROR_CODES.REFRESH_REJECTED,
    message = 'Refresh token is invalid or expired.',
  ) {
    super({
      message,
      error: 'UNAUTHORIZED',
      errorCode: code,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Thrown by retired direct cookie-write endpoints (/auth/set-cookie, /auth/set_cookie). */
export class AuthSessionSetCookieRetiredException extends GoneException {
  constructor() {
    super({
      message: 'Direct session cookie writes are disabled. Use the Auth session endpoint.',
      error: 'ENDPOINT_RETIRED',
      errorCode: AUTH_SESSION_ERROR_CODES.SET_COOKIE_RETIRED,
      statusCode: HttpStatus.GONE,
    });
  }
}
