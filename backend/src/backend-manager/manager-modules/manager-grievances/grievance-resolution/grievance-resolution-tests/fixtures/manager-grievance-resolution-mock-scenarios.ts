// RESPONSIBILITY: Provides canonical 8-state mock scenario catalog for grievance-resolution tests (Gate 9).
// FLOW: Contract specs / frontend mocks -> GRIEVANCE_MOCK_SCENARIOS -> deterministic ApiResponse<T> shapes.

import { HttpStatus } from '@nestjs/common';

import {
  GrievanceCategory,
  GrievanceStatus,
} from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-repositories/grievance.entity';

import type { GrievanceTicketWire } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-types/manager-grievance-resolution.types';

const SAMPLE_TICKET: GrievanceTicketWire = {
  id: '33333333-3333-4333-8333-333333333333',
  memberName: 'Rahul Sharma',
  category: GrievanceCategory.HYGIENE,
  subject: 'Washroom smells bad and no handwash',
  issue: 'Washroom smells bad and no handwash',
  status: GrievanceStatus.OPEN,
  loggedAt: '2026-12-20T08:30:00.000Z',
};

/** 8-state mock catalog matching ApiSuccess<T> / ApiFailure canonical envelope. */
export const GRIEVANCE_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'Grievances loaded.', data: [SAMPLE_TICKET], requestId: 'req-active' },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'No grievances found.', data: [], requestId: 'req-empty' },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: { success: false, data: null, statusCode: HttpStatus.UNAUTHORIZED, error: 'Unauthorized', errorCode: 'GRIEVANCES.AUTH.UNAUTHENTICATED', message: 'Authentication is required to access grievances.', requestId: 'req-401' },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: { success: false, data: null, statusCode: HttpStatus.FORBIDDEN, error: 'Forbidden', errorCode: 'AUTH.ROLE.FORBIDDEN', message: 'Insufficient role permissions.', requestId: 'req-403' },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: { success: false, data: null, statusCode: HttpStatus.NOT_FOUND, error: 'Not Found', errorCode: 'GRIEVANCES.TICKET.NOT_FOUND', message: 'The requested grievance ticket was not found.', requestId: 'req-404' },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      data: null,
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      errorCode: 'COMMON.VALIDATION.FAILED',
      message: 'Validation failed.',
      validationErrors: [{ field: 'memberName', message: 'memberName must be longer than or equal to 1 characters' }],
      requestId: 'req-400',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: { success: false, data: null, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, error: 'Internal Server Error', errorCode: 'GRIEVANCES.TICKET.QUERY_FAILED', message: 'Unable to load grievance records right now.', requestId: 'req-500' },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: { success: false, data: null, statusCode: HttpStatus.GATEWAY_TIMEOUT, error: 'Gateway Timeout', errorCode: 'COMMON.REQUEST.TIMEOUT', message: 'Request timed out.', requestId: 'req-504' },
  },
} as const;
