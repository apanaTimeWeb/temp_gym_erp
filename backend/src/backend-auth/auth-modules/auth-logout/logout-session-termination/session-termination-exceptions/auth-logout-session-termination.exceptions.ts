// RESPONSIBILITY: Sub-module domain exceptions for logout-session-termination (Rule 64).
// FLOW: Orchestrator -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { AUTH_LOGOUT_ERROR_CODES } from '@/backend-auth/auth-modules/auth-logout/logout-session-termination/session-termination-constants/auth-logout-session-termination.constants';

/** Raised when a supplied bearer token fails cryptographic signature verification. */
export class AuthLogoutInvalidTokenException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Supplied authentication token is invalid.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: AUTH_LOGOUT_ERROR_CODES.TOKEN_INVALID,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
