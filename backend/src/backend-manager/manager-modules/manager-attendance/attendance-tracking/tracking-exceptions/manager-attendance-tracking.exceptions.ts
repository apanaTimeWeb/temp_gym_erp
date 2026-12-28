// RESPONSIBILITY: Typed HTTP exceptions for attendance-tracking carrying canonical errorCode & i18nKey (Rules 5, 6, 107).
import { HttpException, HttpStatus } from '@nestjs/common';

import {
  ATTENDANCE_ERROR_CODES,
  ATTENDANCE_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-attendance/attendance-tracking/tracking-constants/manager-attendance-tracking.constants';

class AttendanceDomainException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, message: string, errorCode: string, i18nKey: string) {
    super({ message, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

export class AttendanceUnauthenticatedException extends AttendanceDomainException {
  constructor() { super(HttpStatus.UNAUTHORIZED, 'Authentication required.', ATTENDANCE_ERROR_CODES.UNAUTHENTICATED, ATTENDANCE_I18N_KEYS.UNAUTHENTICATED); }
}

export class AttendanceInvalidIdException extends AttendanceDomainException {
  constructor() { super(HttpStatus.BAD_REQUEST, 'Invalid attendance identifier.', ATTENDANCE_ERROR_CODES.INVALID_ID, ATTENDANCE_I18N_KEYS.INVALID_ID); }
}

export class AttendanceInvalidDateException extends AttendanceDomainException {
  constructor() { super(HttpStatus.BAD_REQUEST, 'Invalid attendance date or range.', ATTENDANCE_ERROR_CODES.INVALID_DATE, ATTENDANCE_I18N_KEYS.INVALID_DATE); }
}

export class AttendanceInvalidTimeException extends AttendanceDomainException {
  constructor() { super(HttpStatus.BAD_REQUEST, 'Invalid check-in time format.', ATTENDANCE_ERROR_CODES.INVALID_TIME, ATTENDANCE_I18N_KEYS.INVALID_TIME); }
}

export class AttendanceInvalidSubjectException extends AttendanceDomainException {
  constructor() { super(HttpStatus.BAD_REQUEST, 'Provide memberId for MEMBER or staffId for STAFF attendance.', ATTENDANCE_ERROR_CODES.INVALID_SUBJECT, ATTENDANCE_I18N_KEYS.INVALID_SUBJECT); }
}

export class AttendanceNotFoundException extends AttendanceDomainException {
  constructor() { super(HttpStatus.NOT_FOUND, 'Attendance record not found.', ATTENDANCE_ERROR_CODES.NOT_FOUND, ATTENDANCE_I18N_KEYS.NOT_FOUND); }
}

export class AttendanceSubjectNotFoundException extends AttendanceDomainException {
  constructor() { super(HttpStatus.NOT_FOUND, 'Referenced member or staff record not found.', ATTENDANCE_ERROR_CODES.SUBJECT_NOT_FOUND, ATTENDANCE_I18N_KEYS.SUBJECT_NOT_FOUND); }
}

export class AttendanceDuplicateException extends AttendanceDomainException {
  constructor() { super(HttpStatus.CONFLICT, 'Attendance is already marked for this date.', ATTENDANCE_ERROR_CODES.DUPLICATE, ATTENDANCE_I18N_KEYS.DUPLICATE); }
}

export class AttendanceAlreadyCheckedOutException extends AttendanceDomainException {
  constructor() { super(HttpStatus.CONFLICT, 'Attendance record is already checked out.', ATTENDANCE_ERROR_CODES.ALREADY_CHECKED_OUT, ATTENDANCE_I18N_KEYS.ALREADY_CHECKED_OUT); }
}

export class AttendanceNotCheckedInException extends AttendanceDomainException {
  constructor() { super(HttpStatus.CONFLICT, 'Cannot check out an absent or on-leave attendance record.', ATTENDANCE_ERROR_CODES.NOT_CHECKED_IN, ATTENDANCE_I18N_KEYS.NOT_CHECKED_IN); }
}

export class AttendanceQueryFailedException extends AttendanceDomainException {
  constructor() { super(HttpStatus.INTERNAL_SERVER_ERROR, 'Failed to fetch attendance data.', ATTENDANCE_ERROR_CODES.QUERY_FAILED, ATTENDANCE_I18N_KEYS.QUERY_FAILED); }
}

export class AttendanceMutationFailedException extends AttendanceDomainException {
  constructor() { super(HttpStatus.INTERNAL_SERVER_ERROR, 'Failed to save attendance record.', ATTENDANCE_ERROR_CODES.MUTATION_FAILED, ATTENDANCE_I18N_KEYS.MUTATION_FAILED); }
}
