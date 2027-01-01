// RESPONSIBILITY: Domain-typed HTTP exceptions for operations-trainer-attendance with stable errorCode & i18n keys (Rules 5, 6, 9, 107).
// FLOW: Controllers/Services/Domain -> typed HttpException -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { TRAINER_ATTENDANCE_ERROR_CODES } from '@/backend-trainer/trainer-modules/trainer-operations/operations-trainer-attendance/trainer-attendance-constants/trainer-operations-trainer-attendance.constants';

class TrainerAttendanceBaseException extends HttpException {
  constructor(status: HttpStatus, errorCode: string, error: string, message: string, i18nKey: string) {
    super({ statusCode: status, errorCode, error, message, i18nKey }, status);
  }
}

export class TrainerAttendanceUnauthenticatedException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      TRAINER_ATTENDANCE_ERROR_CODES.UNAUTHENTICATED,
      ERROR_CATEGORIES.UNAUTHORIZED,
      'Authentication is required to access trainer attendance.',
      'trainer-operations-trainer-attendance-errors.UNAUTHENTICATED',
    );
  }
}

export class TrainerAttendanceStaffMissingException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      TRAINER_ATTENDANCE_ERROR_CODES.STAFF_MISSING,
      ERROR_CATEGORIES.NOT_FOUND,
      'Trainer staff profile was not found for this gym.',
      'trainer-operations-trainer-attendance-errors.STAFF_MISSING',
    );
  }
}

export class TrainerAttendanceForbiddenScopeException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.FORBIDDEN,
      TRAINER_ATTENDANCE_ERROR_CODES.FORBIDDEN_SCOPE,
      ERROR_CATEGORIES.FORBIDDEN,
      'You can only access or modify your own staff attendance records.',
      'trainer-operations-trainer-attendance-errors.FORBIDDEN_SCOPE',
    );
  }
}

export class TrainerAttendanceMemberNotFoundException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      TRAINER_ATTENDANCE_ERROR_CODES.MEMBER_NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
      'Member was not found in this gym branch.',
      'trainer-operations-trainer-attendance-errors.MEMBER_NOT_FOUND',
    );
  }
}

export class TrainerAttendanceMemberNotAssignedException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.FORBIDDEN,
      TRAINER_ATTENDANCE_ERROR_CODES.MEMBER_NOT_ASSIGNED,
      ERROR_CATEGORIES.FORBIDDEN,
      'Member is not assigned to your trainer profile.',
      'trainer-operations-trainer-attendance-errors.MEMBER_NOT_ASSIGNED',
    );
  }
}

export class TrainerAttendanceInvalidPayloadException extends TrainerAttendanceBaseException {
  constructor(message: string) {
    super(
      HttpStatus.BAD_REQUEST,
      TRAINER_ATTENDANCE_ERROR_CODES.INVALID_PAYLOAD,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      message,
      'trainer-operations-trainer-attendance-errors.INVALID_PAYLOAD',
    );
  }
}

export class TrainerAttendanceInvalidTimeRangeException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      TRAINER_ATTENDANCE_ERROR_CODES.INVALID_TIME_RANGE,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      'Check-out time must be greater than or equal to check-in time.',
      'trainer-operations-trainer-attendance-errors.INVALID_TIME_RANGE',
    );
  }
}

export class TrainerAttendanceAlreadyCheckedInException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      TRAINER_ATTENDANCE_ERROR_CODES.ALREADY_CHECKED_IN,
      ERROR_CATEGORIES.CONFLICT,
      'Attendance has already been recorded for this subject on this date.',
      'trainer-operations-trainer-attendance-errors.ALREADY_CHECKED_IN',
    );
  }
}

export class TrainerAttendanceOpenRecordMissingException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      TRAINER_ATTENDANCE_ERROR_CODES.OPEN_RECORD_NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
      'No open attendance record found for check-out.',
      'trainer-operations-trainer-attendance-errors.OPEN_RECORD_NOT_FOUND',
    );
  }
}

export class TrainerAttendanceAlreadyCheckedOutException extends TrainerAttendanceBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      TRAINER_ATTENDANCE_ERROR_CODES.ALREADY_CHECKED_OUT,
      ERROR_CATEGORIES.CONFLICT,
      'You have already checked out for today.',
      'trainer-operations-trainer-attendance-errors.ALREADY_CHECKED_OUT',
    );
  }
}
