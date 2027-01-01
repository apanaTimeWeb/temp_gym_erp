// RESPONSIBILITY: 8-state standalone mock scenario catalog mirroring canonical ApiResponse<T> envelope (Gate 9, Rule 103).
// FLOW: Unit/contract tests & standalone harness -> deterministic ACTIVE/EMPTY/AUTH/VALIDATION/500/TIMEOUT responses.

import { HttpStatus } from '@nestjs/common';

import {
  COMPOSE_ERROR_CODES,
  COMPOSE_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-constants/manager-communications-compose.constants';

import type { CommRecipientWire } from '@/backend-manager/manager-modules/manager-communications/communications-compose/compose-types/manager-communications-compose.types';

export const COMPOSE_SEED_IDS = {
  GYM_ID: '11111111-1111-4111-8111-111111111111',
  BRANCH_ID: '22222222-2222-4222-8222-222222222222',
  ACTOR_ID: '33333333-3333-4333-8333-333333333333',
  MEMBER_ID: '44444444-4444-4444-8444-444444444444',
  CAMPAIGN_ID: '55555555-5555-4555-8555-555555555555',
  REQUEST_ID: '66666666-6666-4666-8666-666666666666',
  IDEMPOTENCY_KEY: '77777777-7777-4777-8777-777777777777',
  DEVICE_SESSION_ID: '88888888-8888-4888-8888-888888888888',
} as const;

export const SAMPLE_SEGMENT_RECIPIENT: CommRecipientWire = {
  memberId: COMPOSE_SEED_IDS.MEMBER_ID,
  name: 'Kavita Jain',
  phone: '9876543225',
  email: 'kavita@example.com',
  status: 'ACTIVE',
  expiryDate: '2026-12-31',
  pendingAmount: 150000,
  pendingAmountMinor: 150000,
  currency: 'INR',
};

export const COMPOSE_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: COMPOSE_MESSAGES.SEGMENT_FETCHED,
      data: [SAMPLE_SEGMENT_RECIPIENT],
      requestId: COMPOSE_SEED_IDS.REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: COMPOSE_MESSAGES.SEGMENT_FETCHED,
      data: [],
      requestId: COMPOSE_SEED_IDS.REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Authentication is required to access campaign compose.',
      data: null,
      error: 'Unauthorized',
      errorCode: COMPOSE_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: COMPOSE_SEED_IDS.REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'Insufficient role permissions for campaign compose.',
      data: null,
      error: 'Forbidden',
      errorCode: 'AUTH.RBAC.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: COMPOSE_SEED_IDS.REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'Requested campaign resource was not found.',
      data: null,
      error: 'Not Found',
      errorCode: 'COMM.COMPOSE.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: COMPOSE_SEED_IDS.REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Email subject is required when sending an email campaign.',
      data: null,
      error: 'Bad Request',
      errorCode: COMPOSE_ERROR_CODES.SUBJECT_REQUIRED,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: COMPOSE_SEED_IDS.REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Unable to load segment recipients right now.',
      data: null,
      error: 'Internal Server Error',
      errorCode: COMPOSE_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: COMPOSE_SEED_IDS.REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Upstream request timed out while queuing campaign.',
      data: null,
      error: 'Gateway Timeout',
      errorCode: 'INFRA.HTTP.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: COMPOSE_SEED_IDS.REQUEST_ID,
    },
  },
} as const;
