// RESPONSIBILITY: Canonical 8-state offline mock response catalog for trainer account-notifications (Rules 28, 82, 94, 101).
// FLOW: Contract specs & standalone harness -> TRAINER_NOTIFICATIONS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_NOTIFICATIONS_ERROR_CODES,
  TRAINER_NOTIFICATIONS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';

import type { TrainerNotificationsListWireData } from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-types/trainer-account-notifications.types';
import type { ApiResponse } from '@/core/types/api-response.types';

/** Deterministic requestId shared by offline contract fixtures. */
export const MOCK_NOTIFICATIONS_REQUEST_ID = '550e8400-e29b-41d4-a716-446655440030';

/** Canonical notification list fixture matching FE TrainerNotificationsResponseSchema 1:1. */
export const MOCK_TRAINER_NOTIFICATIONS_LIST: TrainerNotificationsListWireData = {
  notifications: [
    {
      id: '66666666-6666-4666-8666-666666666661',
      text: 'PT Session Reminder — You have a PT session at 2:00 PM.',
      time: '2026-12-28T08:00:00.000Z',
      unread: true,
      type: 'SYSTEM',
      metadata: { severity: 'INFO' },
    },
  ],
  total: 1,
};

/** All 8 mandatory harness states matching canonical ApiResponse<T> envelope. */
export const TRAINER_NOTIFICATIONS_MOCK_SCENARIOS: Readonly<
  Record<
    | 'ACTIVE'
    | 'EMPTY'
    | 'UNAUTHORIZED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'VALIDATION_ERROR'
    | 'SERVER_500'
    | 'TIMEOUT',
    ApiResponse<TrainerNotificationsListWireData | null>
  >
> = {
  ACTIVE: {
    success: true,
    message: TRAINER_NOTIFICATIONS_MESSAGES.LIST_LOADED,
    data: MOCK_TRAINER_NOTIFICATIONS_LIST,
    meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: MOCK_NOTIFICATIONS_REQUEST_ID,
  },
  EMPTY: {
    success: true,
    message: TRAINER_NOTIFICATIONS_MESSAGES.LIST_LOADED,
    data: { notifications: [], total: 0 },
    meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: MOCK_NOTIFICATIONS_REQUEST_ID,
  },
  UNAUTHORIZED: {
    success: false,
    message: TRAINER_NOTIFICATIONS_MESSAGES.UNAUTHENTICATED,
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: TRAINER_NOTIFICATIONS_ERROR_CODES.UNAUTHENTICATED,
    statusCode: HttpStatus.UNAUTHORIZED,
    requestId: MOCK_NOTIFICATIONS_REQUEST_ID,
  },
  FORBIDDEN: {
    success: false,
    message: 'Verified tenant gym scope is required.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: CORE_ERROR_CODES.TENANT_CONTEXT_MISSING,
    statusCode: HttpStatus.FORBIDDEN,
    requestId: MOCK_NOTIFICATIONS_REQUEST_ID,
  },
  NOT_FOUND: {
    success: false,
    message: TRAINER_NOTIFICATIONS_MESSAGES.NOT_FOUND,
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: TRAINER_NOTIFICATIONS_ERROR_CODES.NOT_FOUND,
    statusCode: HttpStatus.NOT_FOUND,
    requestId: MOCK_NOTIFICATIONS_REQUEST_ID,
  },
  VALIDATION_ERROR: {
    success: false,
    message: 'Validation failed.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: CORE_ERROR_CODES.VALIDATION_DTO_FAILED,
    statusCode: HttpStatus.BAD_REQUEST,
    requestId: MOCK_NOTIFICATIONS_REQUEST_ID,
    validationErrors: [{ field: 'limit', message: 'limit must not be greater than 100' }],
  },
  SERVER_500: {
    success: false,
    message: 'An unexpected error occurred.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: CORE_ERROR_CODES.SYSTEM_INTERNAL_ERROR,
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    requestId: MOCK_NOTIFICATIONS_REQUEST_ID,
  },
  TIMEOUT: {
    success: false,
    message: 'The request timed out. Please retry.',
    data: null,
    error: ERROR_CATEGORIES.TIMEOUT,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    requestId: MOCK_NOTIFICATIONS_REQUEST_ID,
  },
};
