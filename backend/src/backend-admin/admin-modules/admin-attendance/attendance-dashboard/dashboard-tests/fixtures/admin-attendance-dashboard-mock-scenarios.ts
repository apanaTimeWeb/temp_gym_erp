// RESPONSIBILITY: Canonical 8-state mock scenario catalog for standalone testing of attendance-dashboard (Rules 0G, 113).
// FLOW: Unit tests & harness -> ATTENDANCE_MOCK_SCENARIOS -> deterministic masked envelope assertions.

import { HttpStatus } from '@nestjs/common';

import {
  ATTENDANCE_ERROR_CODES,
  ATTENDANCE_MESSAGES,
  StaffAttendanceRole,
  StaffAttendanceShift,
  StaffAttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';
import {
  AttendanceCheckInMethod,
  AttendanceSessionType,
  AttendanceStatus,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-repositories/attendance-record.entity';

import type {
  MemberAttendanceWire,
  StaffAttendanceWire,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-types/admin-attendance-dashboard.types';

export type AttendanceScenarioKey =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export const MOCK_MEMBER_ATTENDANCE: MemberAttendanceWire = {
  id: '96000000-0000-4000-8000-000000000001',
  memberId: '22222222-2222-4222-8222-222222222222',
  memberName: 'Rahul Sharma',
  memberPhone: '••••••3210',
  branchId: '11111111-1111-4111-8111-111111111111',
  branchName: 'Andheri East',
  checkInTime: '2026-12-23T01:00:00.000Z',
  checkOutTime: '2026-12-23T02:30:00.000Z',
  date: '2026-12-23',
  status: AttendanceStatus.PRESENT,
  planName: 'Gold Pro',
  sessionType: AttendanceSessionType.GENERAL,
  checkInMethod: AttendanceCheckInMethod.QR,
};

export const MOCK_STAFF_ATTENDANCE: StaffAttendanceWire = {
  id: '96000000-0000-4000-8000-000000000002',
  staffId: '66666666-6666-4666-8666-666666666661',
  name: 'Rohit Mehta',
  role: StaffAttendanceRole.MANAGER,
  branchName: 'Andheri East',
  shift: StaffAttendanceShift.MORNING,
  checkInTime: '06:00 AM',
  checkOutTime: '03:00 PM',
  duration: '9h 0m',
  status: StaffAttendanceStatus.PRESENT,
  date: '2026-12-23',
  adminNotes: null,
};

export const ATTENDANCE_MOCK_SCENARIOS: Readonly<
  Record<AttendanceScenarioKey, Readonly<Record<string, unknown>>>
> = {
  ACTIVE: {
    success: true,
    message: ATTENDANCE_MESSAGES.RECORDS_LOADED,
    data: [MOCK_MEMBER_ATTENDANCE],
    meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    requestId: '97000000-0000-4000-8000-000000000001',
  },
  EMPTY: {
    success: true,
    message: ATTENDANCE_MESSAGES.RECORDS_LOADED,
    data: [],
    meta: { total: 0, page: 1, limit: 10, totalPages: 0, hasNextPage: false, hasPrevPage: false },
    requestId: '97000000-0000-4000-8000-000000000002',
  },
  UNAUTHORIZED: {
    success: false, statusCode: HttpStatus.UNAUTHORIZED, errorCode: ATTENDANCE_ERROR_CODES.UNAUTHENTICATED,
    error: 'UNAUTHORIZED', message: ATTENDANCE_MESSAGES.ERR_UNAUTHENTICATED, data: null,
    requestId: '97000000-0000-4000-8000-000000000003',
  },
  FORBIDDEN: {
    success: false, statusCode: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN',
    error: 'FORBIDDEN', message: 'Insufficient role permissions.', data: null,
    requestId: '97000000-0000-4000-8000-000000000004',
  },
  NOT_FOUND: {
    success: false, statusCode: HttpStatus.NOT_FOUND, errorCode: ATTENDANCE_ERROR_CODES.NOT_FOUND,
    error: 'NOT_FOUND', message: ATTENDANCE_MESSAGES.ERR_NOT_FOUND, data: null,
    requestId: '97000000-0000-4000-8000-000000000005',
  },
  VALIDATION_ERROR: {
    success: false, statusCode: HttpStatus.BAD_REQUEST, errorCode: ATTENDANCE_ERROR_CODES.INVALID_TIME_ORDER,
    error: 'VALIDATION_ERROR', message: ATTENDANCE_MESSAGES.ERR_INVALID_TIME_ORDER, data: null,
    validationErrors: [{ field: 'checkOutTime', message: 'Check-out precedes check-in.' }],
    requestId: '97000000-0000-4000-8000-000000000006',
  },
  SERVER_500: {
    success: false, statusCode: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: ATTENDANCE_ERROR_CODES.QUERY_FAILED,
    error: 'INTERNAL_SERVER_ERROR', message: ATTENDANCE_MESSAGES.ERR_QUERY_FAILED, data: null,
    requestId: '97000000-0000-4000-8000-000000000007',
  },
  TIMEOUT: {
    success: false, statusCode: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'INFRA.QUERY.TIMEOUT',
    error: 'TIMEOUT', message: 'Request timed out while querying attendance.', data: null,
    requestId: '97000000-0000-4000-8000-000000000008',
  },
};
