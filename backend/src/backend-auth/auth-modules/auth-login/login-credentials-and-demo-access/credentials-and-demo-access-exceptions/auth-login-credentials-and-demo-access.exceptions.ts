// RESPONSIBILITY: Declares typed custom exceptions for auth-login failures (Rules 6, 9, 54, 64, 107).
// FLOW: AuthLoginService -> throws typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import {
  ForbiddenException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  AUTH_LOGIN_ERROR_CODES,
  AUTH_LOGIN_I18N_KEYS,
} from '@/backend-auth/auth-modules/auth-login/login-credentials-and-demo-access/credentials-and-demo-access-constants/auth-login-credentials-and-demo-access.constants';

/** Thrown on unknown email or wrong password (generic message prevents account enumeration). */
export class AuthLoginInvalidCredentialsException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Invalid email or password.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: AUTH_LOGIN_ERROR_CODES.INVALID_CREDENTIALS,
      messageKey: AUTH_LOGIN_I18N_KEYS.INVALID_CREDENTIALS,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Thrown when brute-force lockout policy blocks further attempts (Rule 54). */
export class AuthLoginAccountLockedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Too many failed login attempts. Account is temporarily locked.',
        error: ERROR_CATEGORIES.TOO_MANY_REQUESTS,
        errorCode: AUTH_LOGIN_ERROR_CODES.ACCOUNT_LOCKED,
        messageKey: AUTH_LOGIN_I18N_KEYS.ACCOUNT_LOCKED,
        statusCode: HttpStatus.TOO_MANY_REQUESTS,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

/** Thrown when a user exists but has been deactivated or has no active role membership. */
export class AuthLoginAccountInactiveException extends ForbiddenException {
  constructor() {
    super({
      message: 'This account is inactive or has no active workspace access.',
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: AUTH_LOGIN_ERROR_CODES.ACCOUNT_INACTIVE,
      messageKey: AUTH_LOGIN_I18N_KEYS.ACCOUNT_INACTIVE,
      statusCode: HttpStatus.FORBIDDEN,
    });
  }
}
