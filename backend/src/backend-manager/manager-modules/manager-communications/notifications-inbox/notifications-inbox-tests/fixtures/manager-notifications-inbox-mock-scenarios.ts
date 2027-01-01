// RESPONSIBILITY: 8-state standalone mock scenario catalog mirroring canonical ApiResponse<T> envelope (Gate 9, Rule 103).
// FLOW: Unit/contract tests & standalone harness -> deterministic ACTIVE/EMPTY/AUTH/VALIDATION/500/TIMEOUT responses.

import { HttpStatus } from '@nestjs/common';

import {
  NOTIFS_INBOX_ERROR_CODES,
  NOTIFS_INBOX_MESSAGES,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-constants/manager-notifications-inbox.constants';

import type {
  NotifInboxKpiWire,
  NotifInboxWire,
} from '@/backend-manager/manager-modules/manager-communications/notifications-inbox/notifications-inbox-types/manager-notifications-inbox.types';

export const NOTIFS_INBOX_SEED_IDS = {
  GYM_ID: '11111111-1111-4111-8111-111111111111',
  BRANCH_ID: '22222222-2222-4222-8222-222222222222',
  ACTOR_ID: '33333333-3333-4333-8333-333333333333',
  NOTIF_ID: '44444444-4444-4444-8444-444444444444',
  REQUEST_ID: '66666666-6666-4666-8666-666666666666',
  IDEMPOTENCY_KEY: '77777777-7777-4777-8777-777777777777',
  DEVICE_SESSION_ID: '88888888-8888-4888-8888-888888888888',
} as const;

export const SAMPLE_NOTIFICATION_ITEM: NotifInboxWire = {
  id: NOTIFS_INBOX_SEED_IDS.NOTIF_ID,
  type: 'SYSTEM',
  priority: 'HIGH',
  status: 'UNREAD',
  title: 'Backup Warning',
  message: 'Daily sync completed with 1 retry.',
  memberId: null,
  memberName: null,
  createdAt: '2026-12-26T08:00:00.000Z',
  readAt: null,
};

export const SAMPLE_NOTIFICATION_KPIS: NotifInboxKpiWire = {
  total: 1,
  unread: 1,
  highPriority: 1,
  todayCount: 1,
};

export const NOTIFS_INBOX_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: NOTIFS_INBOX_MESSAGES.FETCHED,
      data: { notifications: [SAMPLE_NOTIFICATION_ITEM], total: 1 },
      requestId: NOTIFS_INBOX_SEED_IDS.REQUEST_ID,
    },
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    body: {
      success: true,
      message: NOTIFS_INBOX_MESSAGES.FETCHED,
      data: { notifications: [], total: 0 },
      requestId: NOTIFS_INBOX_SEED_IDS.REQUEST_ID,
    },
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    body: {
      success: false,
      message: 'Authentication is required to access notifications.',
      data: null,
      error: 'Unauthorized',
      errorCode: NOTIFS_INBOX_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
      requestId: NOTIFS_INBOX_SEED_IDS.REQUEST_ID,
    },
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    body: {
      success: false,
      message: 'Insufficient role permissions for notifications.',
      data: null,
      error: 'Forbidden',
      errorCode: 'AUTH.RBAC.FORBIDDEN',
      statusCode: HttpStatus.FORBIDDEN,
      requestId: NOTIFS_INBOX_SEED_IDS.REQUEST_ID,
    },
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    body: {
      success: false,
      message: 'The requested notification was not found.',
      data: null,
      error: 'Not Found',
      errorCode: NOTIFS_INBOX_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
      requestId: NOTIFS_INBOX_SEED_IDS.REQUEST_ID,
    },
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    body: {
      success: false,
      message: 'Provided notification identifier is not a valid UUID.',
      data: null,
      error: 'Bad Request',
      errorCode: NOTIFS_INBOX_ERROR_CODES.INVALID_ID,
      statusCode: HttpStatus.BAD_REQUEST,
      requestId: NOTIFS_INBOX_SEED_IDS.REQUEST_ID,
    },
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    body: {
      success: false,
      message: 'Unable to load notifications right now.',
      data: null,
      error: 'Internal Server Error',
      errorCode: NOTIFS_INBOX_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      requestId: NOTIFS_INBOX_SEED_IDS.REQUEST_ID,
    },
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    body: {
      success: false,
      message: 'Upstream request timed out while loading notifications.',
      data: null,
      error: 'Gateway Timeout',
      errorCode: 'INFRA.HTTP.TIMEOUT',
      statusCode: HttpStatus.GATEWAY_TIMEOUT,
      requestId: NOTIFS_INBOX_SEED_IDS.REQUEST_ID,
    },
  },
} as const;
