// RESPONSIBILITY: Domain-typed HTTP exceptions for operations-member-attendance with stable errorCode & i18n keys (Rules 5, 6, 9, 107).
// FLOW: Controllers/Services/Domain -> typed HttpException -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { MEMBER_ATTENDANCE_ERROR_CODES } from '@/backend-trainer/trainer-modules/trainer-operations/operations-member-attendance/member-attendance-constants/trainer-operations-member-attendance.constants';

class MemberAttendanceBaseException extends HttpException {
  constructor(status: HttpStatus, errorCode: string, error: string, message: string, i18nKey: string) {
    super({ statusCode: status, errorCode, error, message, i18nKey }, status);
  }
}

export class MemberAttendanceUnauthenticatedException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, MEMBER_ATTENDANCE_ERROR_CODES.UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, 'Authentication is required to access member attendance.', 'trainer-operations-member-attendance-errors.UNAUTHENTICATED');
  }
}

export class MemberAttendanceStaffMissingException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, MEMBER_ATTENDANCE_ERROR_CODES.STAFF_MISSING, ERROR_CATEGORIES.NOT_FOUND, 'Trainer staff profile was not found for this gym.', 'trainer-operations-member-attendance-errors.STAFF_MISSING');
  }
}

export class MemberAttendanceMemberNotFoundException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, MEMBER_ATTENDANCE_ERROR_CODES.MEMBER_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, 'Member was not found in this gym branch.', 'trainer-operations-member-attendance-errors.MEMBER_NOT_FOUND');
  }
}

export class MemberAttendanceMemberNotAssignedException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, MEMBER_ATTENDANCE_ERROR_CODES.MEMBER_NOT_ASSIGNED, ERROR_CATEGORIES.FORBIDDEN, 'Member is not assigned to your trainer profile.', 'trainer-operations-member-attendance-errors.MEMBER_NOT_ASSIGNED');
  }
}

export class MemberAttendanceRecordNotFoundException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, MEMBER_ATTENDANCE_ERROR_CODES.RECORD_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, 'Member attendance record was not found.', 'trainer-operations-member-attendance-errors.RECORD_NOT_FOUND');
  }
}

export class MemberAttendanceForbiddenRecordException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, MEMBER_ATTENDANCE_ERROR_CODES.FORBIDDEN_RECORD, ERROR_CATEGORIES.FORBIDDEN, 'You cannot check out an attendance record for an unassigned member.', 'trainer-operations-member-attendance-errors.FORBIDDEN_RECORD');
  }
}

export class MemberAttendanceInvalidPayloadException extends MemberAttendanceBaseException {
  constructor(message: string) {
    super(HttpStatus.BAD_REQUEST, MEMBER_ATTENDANCE_ERROR_CODES.INVALID_PAYLOAD, ERROR_CATEGORIES.VALIDATION_ERROR, message, 'trainer-operations-member-attendance-errors.INVALID_PAYLOAD');
  }
}

export class MemberAttendanceInvalidTimeRangeException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, MEMBER_ATTENDANCE_ERROR_CODES.INVALID_TIME_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, 'Check-out time must be greater than or equal to check-in time.', 'trainer-operations-member-attendance-errors.INVALID_TIME_RANGE');
  }
}

export class MemberAttendanceAlreadyRecordedException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, MEMBER_ATTENDANCE_ERROR_CODES.ALREADY_RECORDED, ERROR_CATEGORIES.CONFLICT, 'Attendance has already been recorded for this member on this date.', 'trainer-operations-member-attendance-errors.ALREADY_RECORDED');
  }
}

export class MemberAttendanceAlreadyCheckedOutException extends MemberAttendanceBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, MEMBER_ATTENDANCE_ERROR_CODES.ALREADY_CHECKED_OUT, ERROR_CATEGORIES.CONFLICT, 'This attendance record is already checked out.', 'trainer-operations-member-attendance-errors.ALREADY_CHECKED_OUT');
  }
}
