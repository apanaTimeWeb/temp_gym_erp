// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for attendance-dashboard (Rules 28, 36, 48).
// FLOW: Services/Controllers -> throw typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  ATTENDANCE_ERROR_CODES,
  ATTENDANCE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-attendance/attendance-dashboard/dashboard-constants/admin-attendance-dashboard.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class AttendanceUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, ATTENDANCE_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class AttendanceInvalidIdException extends BadRequestException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, ATTENDANCE_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class AttendanceInvalidDateRangeException extends BadRequestException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_INVALID_DATE_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, ATTENDANCE_ERROR_CODES.INVALID_DATE_RANGE, HttpStatus.BAD_REQUEST)); }
}
export class AttendanceInvalidTimeFormatException extends BadRequestException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_INVALID_TIME_FORMAT, ERROR_CATEGORIES.VALIDATION_ERROR, ATTENDANCE_ERROR_CODES.INVALID_TIME_FORMAT, HttpStatus.BAD_REQUEST)); }
}
export class AttendanceInvalidTimeOrderException extends BadRequestException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_INVALID_TIME_ORDER, ERROR_CATEGORIES.VALIDATION_ERROR, ATTENDANCE_ERROR_CODES.INVALID_TIME_ORDER, HttpStatus.BAD_REQUEST)); }
}
export class AttendanceNotFoundException extends NotFoundException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, ATTENDANCE_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class AttendanceBranchNotFoundException extends NotFoundException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, ATTENDANCE_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class AttendanceStaffNotFoundException extends NotFoundException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_STAFF_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, ATTENDANCE_ERROR_CODES.STAFF_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class AttendanceDuplicateRecordException extends ConflictException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_DUPLICATE_RECORD, ERROR_CATEGORIES.CONFLICT, ATTENDANCE_ERROR_CODES.DUPLICATE_RECORD, HttpStatus.CONFLICT)); }
}
export class AttendanceQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, ATTENDANCE_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
export class AttendanceMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(ATTENDANCE_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, ATTENDANCE_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
