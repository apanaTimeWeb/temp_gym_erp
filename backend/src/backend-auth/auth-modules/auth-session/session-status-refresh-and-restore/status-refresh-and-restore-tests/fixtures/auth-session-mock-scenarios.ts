// RESPONSIBILITY: Implements canonical 8-state mock scenario catalog for session-status-refresh-and-restore (Gate 9).
// FLOW: Unit tests & offline harness -> AUTH_SESSION_MOCK_SCENARIOS -> deterministic assertions.

import { HttpStatus } from '@nestjs/common';

const SAMPLE_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440201';

/** Standard 8-state mock scenario catalog required for autonomous sub-modules (Gate 9). */
export const AUTH_SESSION_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'Session refreshed successfully.',
      data: { accessToken: 'mock.new.access', refreshToken: 'mock.new.refresh' },
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  EMPTY: { statusCode: HttpStatus.OK, records: [] as const },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Refresh token reuse detected. Session has been revoked.',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.REFRESH.REJECTED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Access denied.',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: SAMPLE_REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'Session not found.',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'AUTH.SESSION.NOT_FOUND',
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
      validationErrors: [{ field: 'refreshToken', message: 'refreshToken must be a string' }],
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
