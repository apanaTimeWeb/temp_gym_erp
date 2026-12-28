// RESPONSIBILITY: Canonical 8-state offline mock scenario catalog for operations-trainer-attendance (Rule 11, 14-Gate #9).
// FLOW: Jest contract/unit tests & standalone harness -> canonical ApiResponse<T> envelopes.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_ATTENDANCE_ERROR_CODES,
  TRAINER_ATTENDANCE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

import type {
  TrainerAttendanceListWire,
  TrainerAttendanceStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-types/trainer-operations-trainer-attendance.types';

export const ATTEND_ACTIVE_DATA: TrainerAttendanceListWire = {
  attendance: [
    {
      id: '33333333-3333-4333-8333-333333333301',
      type: 'STAFF',
      date: '2026-12-28',
      checkIn: '2026-12-28T06:00:00.000Z',
      checkOut: '2026-12-28T14:00:00.000Z',
      durationMinutes: 480,
      checkInMethod: 'Manual',
      staffId: '22222222-2222-4222-8222-222222222201',
      staff: { id: '22222222-2222-4222-8222-222222222201', name: 'Aarav Trainer', phone: '******3210' },
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      type: 'MEMBER',
      date: '2026-12-28',
      checkIn: '2026-12-28T07:00:00.000Z',
      durationMinutes: undefined,
      checkInMethod: 'QR Code',
      memberId: '44444444-4444-4444-8444-444444444401',
      member: { id: '44444444-4444-4444-8444-444444444401', name: 'Rahul Sharma', phone: '******4321' },
    },
  ],
  total: 2,
  page: 1,
  limit: 10,
};

export const ATTEND_ACTIVE_STATS: TrainerAttendanceStatsWire = {
  totalCheckIns: 2,
  memberCheckIns: 1,
  staffCheckIns: 1,
};

export const ATTEND_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: TRAINER_ATTENDANCE_MESSAGES.LIST_FETCHED,
    data: ATTEND_ACTIVE_DATA,
    meta: { total: 2, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: 'req-attend-active',
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: TRAINER_ATTENDANCE_MESSAGES.LIST_FETCHED,
    data: { attendance: [], total: 0, page: 1, limit: 10 },
    meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: 'req-attend-empty',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required to access trainer attendance.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: TRAINER_ATTENDANCE_ERROR_CODES.UNAUTHENTICATED,
    requestId: 'req-attend-401',
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'You can only access or modify your own staff attendance records.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: TRAINER_ATTENDANCE_ERROR_CODES.FORBIDDEN_SCOPE,
    requestId: 'req-attend-403',
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Trainer staff profile was not found for this gym.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: TRAINER_ATTENDANCE_ERROR_CODES.STAFF_MISSING,
    requestId: 'req-attend-404',
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'Check-out time must be greater than or equal to check-in time.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: TRAINER_ATTENDANCE_ERROR_CODES.INVALID_TIME_RANGE,
    validationErrors: [{ field: 'checkOut', message: 'must be >= checkIn' }],
    requestId: 'req-attend-400',
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Internal server error.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.INTERNAL.ERROR',
    requestId: 'req-attend-500',
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out.',
    data: null,
    error: ERROR_CATEGORIES.TIMEOUT,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    requestId: 'req-attend-504',
  },
} as const;
