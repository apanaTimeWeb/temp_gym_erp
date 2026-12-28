// RESPONSIBILITY: Canonical 8-state offline mock scenario catalog for operations-leave-requests (Rule 11, 14-Gate #9).
// FLOW: Jest contract/unit tests & standalone harness -> canonical ApiResponse<T> envelopes.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_LEAVE_ERROR_CODES,
  TRAINER_LEAVE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

import type { TrainerLeaveRequestWire } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-types/trainer-operations-leave-requests.types';

export const LEAVES_ACTIVE_DATA: TrainerLeaveRequestWire[] = [
  {
    id: '66666666-6666-4666-8666-666666666601',
    trainerId: '22222222-2222-4222-8222-222222222201',
    startDate: '2026-12-30',
    endDate: '2026-12-31',
    reason: 'Family function out of town',
    leaveType: 'Casual Leave',
    status: 'PENDING',
    totalDays: 2,
    createdAt: '2026-12-28T06:00:00.000Z',
  },
];

export const LEAVES_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: TRAINER_LEAVE_MESSAGES.LIST_FETCHED,
    data: LEAVES_ACTIVE_DATA,
    meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: 'req-leaves-active',
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: TRAINER_LEAVE_MESSAGES.LIST_FETCHED,
    data: [],
    meta: { total: 0, page: 1, limit: 20, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: 'req-leaves-empty',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required to manage leave requests.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: TRAINER_LEAVE_ERROR_CODES.UNAUTHENTICATED,
    requestId: 'req-leaves-401',
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'You can only withdraw your own leave requests.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: TRAINER_LEAVE_ERROR_CODES.FORBIDDEN_LEAVE,
    requestId: 'req-leaves-403',
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Leave request was not found.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: TRAINER_LEAVE_ERROR_CODES.LEAVE_NOT_FOUND,
    requestId: 'req-leaves-404',
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'Leave end date must be greater than or equal to start date.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: TRAINER_LEAVE_ERROR_CODES.INVALID_DATE_RANGE,
    validationErrors: [{ field: 'endDate', message: 'must be >= startDate' }],
    requestId: 'req-leaves-400',
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Internal server error.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.INTERNAL.ERROR',
    requestId: 'req-leaves-500',
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out.',
    data: null,
    error: ERROR_CATEGORIES.TIMEOUT,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    requestId: 'req-leaves-504',
  },
} as const;
