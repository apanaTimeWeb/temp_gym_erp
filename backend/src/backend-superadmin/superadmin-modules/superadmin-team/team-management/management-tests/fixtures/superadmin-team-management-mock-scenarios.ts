// RESPONSIBILITY: Canonical 8-state mock scenario catalog for team-management (Gate 9).
// FLOW: Unit tests -> TEAM_MANAGEMENT_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

const SAMPLE_REQ = '550e8400-e29b-41d4-a716-446655440701';

/** Standard 8-state mock catalog (Gate 9). */
export const TEAM_MANAGEMENT_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true as const,
      message: 'OK',
      data: { users: [], roles: [], alerts: [] },
      requestId: SAMPLE_REQ,
    },
  },
  EMPTY: { statusCode: HttpStatus.OK, records: [] as const },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false as const,
      message: 'Unauthorized',
      data: null,
      error: 'UNAUTHORIZED',
      errorCode: 'AUTH.TOKEN.MISSING',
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
      message: 'Alert not found',
      data: null,
      error: 'NOT_FOUND',
      errorCode: 'SUPERADMIN.TEAM.ALERT_NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: SAMPLE_REQ,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false as const,
      message: 'Duplicate alert name',
      data: null,
      error: 'VALIDATION_ERROR',
      errorCode: 'SUPERADMIN.TEAM.DUPLICATE_ALERT_NAME',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: SAMPLE_REQ,
      validationErrors: [],
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false as const,
      message: 'Internal error',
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
