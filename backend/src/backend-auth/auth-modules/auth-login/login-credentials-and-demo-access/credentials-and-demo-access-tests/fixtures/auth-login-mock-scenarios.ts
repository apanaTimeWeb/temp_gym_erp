// RESPONSIBILITY: Implements canonical 8-state mock scenario catalog for auth-login (Gate 9 & Sec 20).
// FLOW: Unit tests & offline harness -> AUTH_LOGIN_MOCK_SCENARIOS -> deterministic assertions.

import { HttpStatus } from '@nestjs/common';

import { UserRole } from '@/core/constants/auth.roles.constants';

const SAMPLE_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440101';

/** Standard 8-state mock scenario catalog required for autonomous sub-modules (Gate 9). */
export const AUTH_LOGIN_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Signed in successfully.',
      data: {
        accessToken: 'mock.access.jwt',
        refreshToken: 'mock.refresh.jwt',
        user: {
          id: '550e8400-e29b-41d4-a716-446655440110',
          name: 'Vikram Rao',
          email: 'owner@demo.gym',
          role: UserRole.ADMIN,
          tenantId: '550e8400-e29b-41d4-a716-446655440120',
        },
      },
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  EMPTY: { statusCode: HttpStatus.OK, records: [] as const },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Invalid email or password.',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.LOGIN.BACKEND_REJECTED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Account is inactive or has no assigned workspace.',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.LOGIN.ACCOUNT_INACTIVE',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'User account not found.',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'AUTH.USER.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      message: 'Validation failed.',
      data: null,
      error: 'VALIDATION_ERROR',
      errorCode: 'VALIDATION.DTO.FAILED',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: SAMPLE_REQUEST_ID,
      validationErrors: [{ field: 'email', message: 'email must be an email' }],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'An unexpected internal error occurred.',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      message: 'Request timed out.',
      data: null,
      error: 'TIMEOUT',
      errorCode: 'SYSTEM.REQUEST.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
} as const;
