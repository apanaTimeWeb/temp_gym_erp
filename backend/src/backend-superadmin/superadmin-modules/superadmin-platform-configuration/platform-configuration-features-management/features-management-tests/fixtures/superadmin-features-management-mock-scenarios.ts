// RESPONSIBILITY: Canonical 8-state mock scenario catalog for features-management (Gate 9).
// FLOW: Unit tests & offline harness -> FEATURES_MANAGEMENT_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

const SAMPLE_REQ = '550e8400-e29b-41d4-a716-446655442101';

/** Standard 8-state mock scenario catalog (Gate 9). */
export const FEATURES_MANAGEMENT_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'OK',
      data: { flags: [], notes: [] },
      requestId: SAMPLE_REQ,
    },
  },
  EMPTY: { statusCode: HttpStatus.OK, records: [] as const },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Authentication required.',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'SUPERADMIN.FEATURE_FLAG.UNAUTHENTICATED',
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: SAMPLE_REQ,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false as const,
      message: 'Forbidden',
      data: null,
      error: 'FORBIDDEN',
      errorCode: 'AUTH.ROLE.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: SAMPLE_REQ,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false as const,
      message: 'Feature flag not found.',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'SUPERADMIN.FEATURE_FLAG.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: SAMPLE_REQ,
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
      requestId: SAMPLE_REQ,
      validationErrors: [],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'Internal error.',
      data: null,
      error: 'INTERNAL_SERVER_ERROR',
      errorCode: 'SYSTEM.REQUEST.INTERNAL_ERROR',
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: SAMPLE_REQ,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false as const,
      message: 'Timeout',
      data: null,
      error: 'TIMEOUT',
      errorCode: 'SYSTEM.REQUEST.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: SAMPLE_REQ,
    },
  },
} as const;
