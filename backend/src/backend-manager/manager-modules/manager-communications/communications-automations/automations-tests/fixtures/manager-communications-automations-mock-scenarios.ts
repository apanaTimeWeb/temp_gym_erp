// RESPONSIBILITY: Provides canonical 8-state mock scenario catalog for communications-automations tests (Gate 9).
// FLOW: Contract specs / frontend mocks -> COMM_AUTOMATION_MOCK_SCENARIOS -> deterministic ApiResponse<T> shapes.

import { HttpStatus } from '@nestjs/common';

import {
  CommAutomationChannel,
  CommAutomationType,
} from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-repositories/communication-automation.entity';

import type { CommAutomationWire } from '@/backend-manager/manager-modules/manager-communications/communications-automations/automations-types/manager-communications-automations.types';

const SAMPLE_RULE: CommAutomationWire = {
  id: '33333333-3333-4333-8333-333333333333',
  type: CommAutomationType.BIRTHDAY,
  title: 'Birthday Wishes',
  description: 'Automatically send a WhatsApp wish on member birthdays at 9:00 AM.',
  enabled: true,
  channel: CommAutomationChannel.WHATSAPP,
  messageTemplate: 'Hi {name}, wishing you a very Happy Birthday from GymSmart!',
  sendTime: '09:00',
};

/** 8-state mock catalog matching ApiSuccess<T> / ApiFailure canonical envelope. */
export const COMM_AUTOMATION_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'Automations loaded.', data: [SAMPLE_RULE], requestId: 'req-active' },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: { success: true, message: 'No automation rules configured.', data: [], requestId: 'req-empty' },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: { success: false, data: null, statusCode: HttpStatus.UNAUTHORIZED, error: 'Unauthorized', errorCode: 'COMM.AUTH.UNAUTHENTICATED', message: 'Authentication is required to access communication automations.', requestId: 'req-401' },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: { success: false, data: null, statusCode: HttpStatus.FORBIDDEN, error: 'Forbidden', errorCode: 'AUTH.ROLE.FORBIDDEN', message: 'Insufficient role permissions.', requestId: 'req-403' },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: { success: false, data: null, statusCode: HttpStatus.NOT_FOUND, error: 'Not Found', errorCode: 'COMM.AUTOMATION.NOT_FOUND', message: 'The requested automation rule was not found.', requestId: 'req-404' },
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
      validationErrors: [{ field: 'sendTime', message: 'sendTime must match ^([01]\\d|2[0-3]):[0-5]\\d$ regular expression' }],
      requestId: 'req-400',
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: { success: false, data: null, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, error: 'Internal Server Error', errorCode: 'COMM.AUTOMATION.QUERY_FAILED', message: 'Unable to load communication automations right now.', requestId: 'req-500' },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: { success: false, data: null, statusCode: HttpStatus.GATEWAY_TIMEOUT, error: 'Gateway Timeout', errorCode: 'COMMON.REQUEST.TIMEOUT', message: 'Request timed out.', requestId: 'req-504' },
  },
} as const;
