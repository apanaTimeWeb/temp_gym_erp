// RESPONSIBILITY: Provides canonical 8-state mock scenario catalog for support-tickets tests (Gate 9).
// FLOW: Contract specs / frontend mocks -> SUPPORT_TICKET_MOCK_SCENARIOS -> deterministic ApiResponse<T> shapes.

import { HttpStatus } from '@nestjs/common';

import {
  BranchSupportPriority,
  BranchSupportStatus,
} from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-repositories/support-ticket.entity';

import type { SupportTicketWire } from '@/backend-manager/manager-modules/manager-help-support/support-tickets/support-tickets-types/manager-support-tickets.types';

const SAMPLE_TICKET: SupportTicketWire = {
  id: '33333333-3333-4333-8333-333333333333',
  ticketNumber: 'TICK-8025',
  subject: 'SMS Gateway Balance Running Low',
  category: 'Technical Issue',
  priority: BranchSupportPriority.URGENT,
  status: BranchSupportStatus.OPEN,
  createdAt: '2026-12-20T11:00:00.000Z',
  updatedAt: '2026-12-20T11:00:00.000Z',
  description: 'Promotional and OTP SMS gateway quota is below 500 units.',
  messages: [
    {
      id: '44444444-4444-4444-8444-444444444444',
      senderRole: 'MANAGER',
      senderName: 'Gym Manager',
      message: 'Promotional and OTP SMS gateway quota is below 500 units.',
      sentAt: '2026-12-20T11:00:00.000Z',
    },
  ],
};

/** 8-state mock catalog matching ApiSuccess<T> / ApiFailure canonical envelope. */
export const SUPPORT_TICKET_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'Support tickets loaded.', data: [SAMPLE_TICKET], requestId: 'req-active' },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'No support tickets found.', data: [], requestId: 'req-empty' },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: { success: false, data: null, statusCode: HttpStatus.UNAUTHORIZED, error: 'Unauthorized', errorCode: 'SUPPORT.AUTH.UNAUTHENTICATED', message: 'Authentication is required to access support tickets.', requestId: 'req-401' },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: { success: false, data: null, statusCode: HttpStatus.FORBIDDEN, error: 'Forbidden', errorCode: 'AUTH.ROLE.FORBIDDEN', message: 'Insufficient role permissions.', requestId: 'req-403' },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: { success: false, data: null, statusCode: HttpStatus.NOT_FOUND, error: 'Not Found', errorCode: 'SUPPORT.TICKET.NOT_FOUND', message: 'The requested support ticket was not found.', requestId: 'req-404' },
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
      validationErrors: [{ field: 'subject', message: 'subject must be longer than or equal to 5 characters' }],
      requestId: 'req-400',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: { success: false, data: null, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, error: 'Internal Server Error', errorCode: 'SUPPORT.TICKET.QUERY_FAILED', message: 'Unable to load support tickets right now.', requestId: 'req-500' },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: { success: false, data: null, statusCode: HttpStatus.GATEWAY_TIMEOUT, error: 'Gateway Timeout', errorCode: 'COMMON.REQUEST.TIMEOUT', message: 'Request timed out.', requestId: 'req-504' },
  },
} as const;
