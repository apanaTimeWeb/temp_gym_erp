// RESPONSIBILITY: Provides 8-state canonical mock fixture catalog for auth-password-reset/password-reset-otp-recovery (Rule 27 & Gate 9).
// FLOW: Consumed exclusively by local unit tests and standalone harness — NEVER imported in production code.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  AUTH_PASSWORD_RESET_ERROR_CODES,
  AUTH_PASSWORD_RESET_MESSAGES,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-constants/auth-password-reset-otp-recovery.constants';

import type {
  ActiveResetUserRow,
  PasswordResetChallengeRow,
} from '@/backend-auth/auth-modules/auth-password-reset/password-reset-otp-recovery/otp-recovery-types/auth-password-reset-otp-recovery.types';

export const FIXTURE_RESET_USER: ActiveResetUserRow = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'member.reset@smartgym360.test',
};

export const FIXTURE_REQUEST_ID = '22222222-2222-4222-8222-222222222222';
export const FIXTURE_CHALLENGE_ID = '33333333-3333-4333-8333-333333333333';

export function buildFixtureChallenge(
  overrides: Partial<PasswordResetChallengeRow> = {},
): PasswordResetChallengeRow {
  return {
    id: FIXTURE_CHALLENGE_ID,
    userId: FIXTURE_RESET_USER.id,
    emailHash: 'a'.repeat(64),
    otpHash: 'b'.repeat(64),
    resetTokenHash: null,
    attempts: 0,
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    consumedAt: null,
    ...overrides,
  };
}

/** Canonical 8-state response catalog matching Critical Structure Gate 11. */
export const AUTH_PASSWORD_RESET_MOCK_CATALOG = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: AUTH_PASSWORD_RESET_MESSAGES.REQUEST_ACCEPTED,
      data: { transport: 'dev_sink' as const },
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: AUTH_PASSWORD_RESET_MESSAGES.REQUEST_ACCEPTED,
      data: { transport: 'none' as const },
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Unauthorized request.',
      data: null,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: 'AUTH.TOKEN.MISSING',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Access forbidden.',
      data: null,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'Resource not found.',
      data: null,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: 'SYSTEM.RESOURCE.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      message: 'Verification code is invalid or expired.',
      data: null,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: AUTH_PASSWORD_RESET_ERROR_CODES.OTP_INVALID,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'An unexpected error occurred.',
      data: null,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      message: 'Request timed out.',
      data: null,
      error: ERROR_CATEGORIES.TIMEOUT,
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: FIXTURE_REQUEST_ID,
    },
  },
} as const;
