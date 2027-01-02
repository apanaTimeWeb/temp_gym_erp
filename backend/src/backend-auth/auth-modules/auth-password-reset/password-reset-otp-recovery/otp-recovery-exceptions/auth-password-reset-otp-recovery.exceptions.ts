// RESPONSIBILITY: Declares typed custom exceptions for OTP password reset failures (Rules 6, 9, 64, 107).
// FLOW: Orchestrator -> throws typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import { BadRequestException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  AUTH_PASSWORD_RESET_ERROR_CODES,
  AUTH_PASSWORD_RESET_I18N_KEYS,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-constants/auth-password-reset-otp-recovery.constants';

/** Thrown when an OTP challenge is missing, expired, exhausted, or does not match. */
export class AuthPasswordResetOtpInvalidException extends BadRequestException {
  constructor() {
    super({
      message: 'Verification code is invalid or expired.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: AUTH_PASSWORD_RESET_ERROR_CODES.OTP_INVALID,
      messageKey: AUTH_PASSWORD_RESET_I18N_KEYS.OTP_INVALID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when a reset grant token is missing, expired, already consumed, or invalid. */
export class AuthPasswordResetTokenInvalidException extends BadRequestException {
  constructor() {
    super({
      message: 'Reset session is invalid or expired.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: AUTH_PASSWORD_RESET_ERROR_CODES.TOKEN_INVALID,
      messageKey: AUTH_PASSWORD_RESET_I18N_KEYS.TOKEN_INVALID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
