// RESPONSIBILITY: 8-state standalone mock scenario catalog mirroring canonical ApiResponse<T> envelope (Gate 9, Rule 103).
// FLOW: Unit/contract tests & standalone harness -> deterministic ACTIVE/EMPTY/AUTH/VALIDATION/500/TIMEOUT responses.

import { HttpStatus } from '@nestjs/common';

import {
  HISTORY_ERROR_CODES,
  HISTORY_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-constants/manager-communications-history.constants';

import type {
  HistoryCampaignWire,
  HistoryKpiWire,
} from '@/backend-manager/manager-modules/manager-communications/communications-history/history-types/manager-communications-history.types';

export const HISTORY_SEED_IDS = {
  GYM_ID: '11111111-1111-4111-8111-111111111111',
  BRANCH_ID: '22222222-2222-4222-8222-222222222222',
  ACTOR_ID: '33333333-3333-4333-8333-333333333333',
  CAMPAIGN_ID: '55555555-5555-4555-8555-555555555555',
  REQUEST_ID: '66666666-6666-4666-8666-666666666666',
  DEVICE_SESSION_ID: '88888888-8888-4888-8888-888888888888',
} as const;

export const SAMPLE_HISTORY_CAMPAIGN: HistoryCampaignWire = {
  id: HISTORY_SEED_IDS.CAMPAIGN_ID,
  title: 'June Renewal Reminder',
  channel: 'whatsapp',
  segment: 'expiring_7_days',
  segmentLabel: 'Expiring in 7 Days',
  message: 'Hi! Your membership expires soon.',
  recipientCount: 18,
  sentCount: 0,
  status: 'scheduled',
  sentAt: '2026-12-26T08:00:00.000Z',
  sentBy: 'Manager',
  failedCount: 0,
  deliveredCount: 0,
  scheduledAt: '2026-12-26T08:00:00.000Z',
};

export const SAMPLE_HISTORY_KPIS: HistoryKpiWire = {
  totalSent: 0,
  whatsappSent: 0,
  emailSent: 0,
  campaignsThisMonth: 1,
};

export const HISTORY_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: HISTORY_MESSAGES.CAMPAIGNS_FETCHED,
      data: { campaigns: [SAMPLE_HISTORY_CAMPAIGN], total: 1 },
      requestId: HISTORY_SEED_IDS.REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: HISTORY_MESSAGES.CAMPAIGNS_FETCHED,
      data: { campaigns: [], total: 0 },
      requestId: HISTORY_SEED_IDS.REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Authentication is required to access communication history.',
      data: null,
      error: 'Unauthorized',
      errorCode: HISTORY_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: HISTORY_SEED_IDS.REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'Insufficient role permissions for communication history.',
      data: null,
      error: 'Forbidden',
      errorCode: 'AUTH.RBAC.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: HISTORY_SEED_IDS.REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'Requested campaign history resource was not found.',
      data: null,
      error: 'Not Found',
      errorCode: 'COMM.HISTORY.NOT_FOUND',
      statusCode: HttpStatus.NOT_FOUND,
      requestId: HISTORY_SEED_IDS.REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Invalid query parameters.',
      data: null,
      error: 'Bad Request',
      errorCode: 'VALIDATION.QUERY.INVALID',
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: HISTORY_SEED_IDS.REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Unable to load communication history right now.',
      data: null,
      error: 'Internal Server Error',
      errorCode: HISTORY_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: HISTORY_SEED_IDS.REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Upstream request timed out while loading campaign history.',
      data: null,
      error: 'Gateway Timeout',
      errorCode: 'INFRA.HTTP.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: HISTORY_SEED_IDS.REQUEST_ID,
    },
  },
} as const;
