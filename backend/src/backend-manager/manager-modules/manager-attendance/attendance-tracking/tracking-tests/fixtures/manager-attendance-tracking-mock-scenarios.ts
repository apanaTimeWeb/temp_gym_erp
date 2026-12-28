// RESPONSIBILITY: 8-state mock scenario catalog for attendance-tracking standalone testing (Gate 9, Rule 112).
import { HttpStatus } from '@nestjs/common';

import { ATTENDANCE_ERROR_CODES } from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';

export const ATTENDANCE_TRACKING_MOCK_SCENARIOS = {
  ACTIVE: { status: HttpStatus.OK, data: { attendances: [{ id: '11111111-1111-4111-8111-111111111111', date: '2026-12-26', type: 'MEMBER', status: 'PRESENT', checkInMethod: 'Manual', member: { name: 'Amit Sharma' } }], total: 1 } },
  EMPTY: { status: HttpStatus.OK, data: { attendances: [], total: 0 } },
  UNAUTHORIZED: { status: HttpStatus.UNAUTHORIZED, errorCode: ATTENDANCE_ERROR_CODES.UNAUTHENTICATED },
  FORBIDDEN: { status: HttpStatus.FORBIDDEN, errorCode: 'AUTH.ROLE.FORBIDDEN' },
  NOT_FOUND: { status: HttpStatus.NOT_FOUND, errorCode: ATTENDANCE_ERROR_CODES.NOT_FOUND },
  VALIDATION_ERROR: { status: HttpStatus.BAD_REQUEST, errorCode: ATTENDANCE_ERROR_CODES.INVALID_DATE },
  SERVER_500: { status: HttpStatus.INTERNAL_SERVER_ERROR, errorCode: ATTENDANCE_ERROR_CODES.QUERY_FAILED },
  TIMEOUT: { status: HttpStatus.GATEWAY_TIMEOUT, errorCode: 'INFRA.DATABASE.TIMEOUT' },
} as const;
