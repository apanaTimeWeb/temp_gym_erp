// RESPONSIBILITY: 8-state mock scenario catalog for offline unit/contract verification of attendance-reports (Rule 49).
// FLOW: Unit/contract specs -> ATTENDANCE_REPORTS_MOCK_SCENARIOS.

import { HttpStatus } from '@nestjs/common';

export type AttendanceReportsScenarioState =
  | 'ACTIVE'
  | 'EMPTY'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'SERVER_500'
  | 'TIMEOUT';

export interface AttendanceReportsMockScenario {
  readonly state: AttendanceReportsScenarioState;
  readonly httpStatus: number;
  readonly errorCode: string | null;
  readonly description: string;
}

export const ATTENDANCE_REPORTS_MOCK_SCENARIOS: Readonly<Record<AttendanceReportsScenarioState, AttendanceReportsMockScenario>> = {
  ACTIVE: {
    state: 'ACTIVE',
    httpStatus: HttpStatus.OK,
    errorCode: null,
    description: 'Returns aggregated branch attendanceSummary and 7-day attendanceHeatmap.',
  },
  EMPTY: {
    state: 'EMPTY',
    httpStatus: HttpStatus.OK,
    errorCode: null,
    description: 'Returns zero check-ins, 0% attendanceRate, and N/A peakDay when no records fall in range.',
  },
  UNAUTHORIZED: {
    state: 'UNAUTHORIZED',
    httpStatus: HttpStatus.UNAUTHORIZED,
    errorCode: 'ATTENDANCE_REPORTS.AUTH.UNAUTHENTICATED',
    description: 'Missing or unverified authenticated actor.',
  },
  FORBIDDEN: {
    state: 'FORBIDDEN',
    httpStatus: HttpStatus.FORBIDDEN,
    errorCode: 'AUTH.FORBIDDEN',
    description: 'Caller role is not UserRole.ADMIN.',
  },
  NOT_FOUND: {
    state: 'NOT_FOUND',
    httpStatus: HttpStatus.NOT_FOUND,
    errorCode: 'ATTENDANCE_REPORTS.BRANCH.NOT_FOUND',
    description: 'Requested branchId does not exist or belongs to another gym.',
  },
  VALIDATION_ERROR: {
    state: 'VALIDATION_ERROR',
    httpStatus: HttpStatus.BAD_REQUEST,
    errorCode: 'ATTENDANCE_REPORTS.DATES.INVALID',
    description: 'Invalid ISO date, reversed range, span > 366 days, or non-UUID branchId.',
  },
  SERVER_500: {
    state: 'SERVER_500',
    httpStatus: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: 'ATTENDANCE_REPORTS.QUERY.FAILED',
    description: 'Unexpected TENANT_DB failure mapped to safe sanitized 500 exception.',
  },
  TIMEOUT: {
    state: 'TIMEOUT',
    httpStatus: HttpStatus.GATEWAY_TIMEOUT,
    errorCode: 'ATTENDANCE_REPORTS.QUERY.FAILED',
    description: 'Statement timeout exceeded on aggregate attendance query.',
  },
};
