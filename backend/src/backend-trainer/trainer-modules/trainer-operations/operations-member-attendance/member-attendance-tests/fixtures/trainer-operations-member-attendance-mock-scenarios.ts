// RESPONSIBILITY: Canonical 8-state offline mock scenario catalog for operations-member-attendance (Rule 11, 14-Gate #9).
// FLOW: Jest contract/unit tests & standalone harness -> canonical ApiResponse<T> envelopes.

import { HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  MEMBER_ATTENDANCE_ERROR_CODES,
  MEMBER_ATTENDANCE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

import type {
  MemberAttendanceListWire,
  MemberAttendanceStatsWire,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-types/trainer-operations-member-attendance.types';

export const MEMBER_ATTEND_ACTIVE_DATA: MemberAttendanceListWire = {
  attendance: [
    {
      id: '55555555-5555-4555-8555-555555555501',
      type: 'MEMBER',
      date: '2026-12-28',
      checkIn: '2026-12-28T06:30:00.000Z',
      checkOut: '2026-12-28T08:00:00.000Z',
      durationMinutes: 90,
      checkInMethod: 'Manual',
      sessionType: 'PT',
      memberId: '44444444-4444-4444-8444-444444444401',
      member: { id: '44444444-4444-4444-8444-444444444401', name: 'Rahul Sharma', phone: '******3210' },
    },
  ],
  total: 1,
  page: 1,
  limit: 10,
};

export const MEMBER_ATTEND_ACTIVE_STATS: MemberAttendanceStatsWire = {
  totalCheckIns: 3,
  memberCheckIns: 2,
  staffCheckIns: 1,
};

export const MEMBER_ATTEND_MOCK_SCENARIOS = {
  ACTIVE: {
    statusCode: HttpStatus.OK,
    success: true,
    message: MEMBER_ATTENDANCE_MESSAGES.LIST_FETCHED,
    data: MEMBER_ATTEND_ACTIVE_DATA,
    meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: 'req-mattend-active',
  },
  EMPTY: {
    statusCode: HttpStatus.OK,
    success: true,
    message: MEMBER_ATTENDANCE_MESSAGES.LIST_FETCHED,
    data: { attendance: [], total: 0, page: 1, limit: 10 },
    meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: 'req-mattend-empty',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    success: false,
    message: 'Authentication is required to access member attendance.',
    data: null,
    error: ERROR_CATEGORIES.UNAUTHORIZED,
    errorCode: MEMBER_ATTENDANCE_ERROR_CODES.UNAUTHENTICATED,
    requestId: 'req-mattend-401',
  },
  FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    success: false,
    message: 'Member is not assigned to your trainer profile.',
    data: null,
    error: ERROR_CATEGORIES.FORBIDDEN,
    errorCode: MEMBER_ATTENDANCE_ERROR_CODES.MEMBER_NOT_ASSIGNED,
    requestId: 'req-mattend-403',
  },
  NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    success: false,
    message: 'Member attendance record was not found.',
    data: null,
    error: ERROR_CATEGORIES.NOT_FOUND,
    errorCode: MEMBER_ATTENDANCE_ERROR_CODES.RECORD_NOT_FOUND,
    requestId: 'req-mattend-404',
  },
  VALIDATION_ERROR: {
    statusCode: HttpStatus.BAD_REQUEST,
    success: false,
    message: 'Check-out time must be greater than or equal to check-in time.',
    data: null,
    error: ERROR_CATEGORIES.VALIDATION_ERROR,
    errorCode: MEMBER_ATTENDANCE_ERROR_CODES.INVALID_TIME_RANGE,
    validationErrors: [{ field: 'checkOut', message: 'must be >= checkIn' }],
    requestId: 'req-mattend-400',
  },
  SERVER_500: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    success: false,
    message: 'Internal server error.',
    data: null,
    error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
    errorCode: 'SYSTEM.INTERNAL.ERROR',
    requestId: 'req-mattend-500',
  },
  TIMEOUT: {
    statusCode: HttpStatus.GATEWAY_TIMEOUT,
    success: false,
    message: 'Request timed out.',
    data: null,
    error: ERROR_CATEGORIES.TIMEOUT,
    errorCode: 'SYSTEM.REQUEST.TIMEOUT',
    requestId: 'req-mattend-504',
  },
} as const;
