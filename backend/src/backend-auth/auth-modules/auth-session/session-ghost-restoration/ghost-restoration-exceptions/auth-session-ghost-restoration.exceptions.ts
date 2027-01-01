// RESPONSIBILITY: Sub-module exceptions for session-ghost-restoration (Rules 64, 103).
// FLOW: Ghost orchestrator -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { BadRequestException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { AUTH_GHOST_ERROR_CODES } from '@/backend-auth/auth-modules/auth-session/session-ghost-restoration/ghost-restoration-constants/auth-session-ghost-restoration.constants';

/** Raised when Idempotency-Key header is missing or malformed on exit-ghost-login mutation (Rule 103). */
export class AuthGhostIdempotencyException extends BadRequestException {
  constructor(errorCode: string, message: string) {
    super({
      message,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: errorCode || AUTH_GHOST_ERROR_CODES.IDEMPOTENCY_REQUIRED,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
