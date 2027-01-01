// RESPONSIBILITY: Typed HTTP exceptions with stable ATTENDANCE_REPORTS.* error codes (Rules 28, 36, 48).
// FLOW: QueryService/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  ATTENDANCE_REPORTS_ERROR_CODES,
  ATTENDANCE_REPORTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-reports/reports-constants/admin-attendance-reports.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class AttendanceReportsUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(ATTENDANCE_REPORTS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, ATTENDANCE_REPORTS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class AttendanceReportsInvalidIdException extends BadRequestException {
  constructor() { super(err(ATTENDANCE_REPORTS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, ATTENDANCE_REPORTS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class AttendanceReportsInvalidDatesException extends BadRequestException {
  constructor() { super(err(ATTENDANCE_REPORTS_MESSAGES.ERR_INVALID_DATES, ERROR_CATEGORIES.VALIDATION_ERROR, ATTENDANCE_REPORTS_ERROR_CODES.INVALID_DATES, HttpStatus.BAD_REQUEST)); }
}
export class AttendanceReportsBranchNotFoundException extends NotFoundException {
  constructor() { super(err(ATTENDANCE_REPORTS_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, ATTENDANCE_REPORTS_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class AttendanceReportsQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(ATTENDANCE_REPORTS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, ATTENDANCE_REPORTS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
