// RESPONSIBILITY: Typed HTTP exceptions with canonical errorCode & i18n keys for trainer-schedule (Rules 5, 6, 107).
// FLOW: Domain/Service/Orchestrator -> throws typed exception -> GlobalExceptionFilter formats ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  SHIFT_ERROR_CODES,
  SHIFT_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/trainer-schedule/trainer-schedule-constants/manager-trainer-schedule.constants';

export class ManagerScheduleBaseException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, errorCode: string, i18nKey: string, fallbackMessage: string) {
    super({ message: fallbackMessage, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

export class ShiftUnauthenticatedException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, SHIFT_ERROR_CODES.UNAUTHENTICATED, SHIFT_I18N_KEYS.UNAUTHENTICATED, 'Authentication required.');
  }
}

export class ShiftInvalidIdException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, SHIFT_ERROR_CODES.INVALID_ID, SHIFT_I18N_KEYS.INVALID_ID, 'Invalid shift identifier.');
  }
}

export class ShiftInvalidTimeRangeException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, SHIFT_ERROR_CODES.INVALID_TIME_RANGE, SHIFT_I18N_KEYS.INVALID_TIME_RANGE, 'End time must be after start time.');
  }
}

export class ShiftEmptyUpdateException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, SHIFT_ERROR_CODES.EMPTY_UPDATE, SHIFT_I18N_KEYS.EMPTY_UPDATE, 'At least one field must be provided to update a shift.');
  }
}

export class ShiftSelfSubstituteException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, SHIFT_ERROR_CODES.SELF_SUBSTITUTE, SHIFT_I18N_KEYS.SELF_SUBSTITUTE, 'A trainer cannot substitute for themselves.');
  }
}

export class ShiftNotFoundException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, SHIFT_ERROR_CODES.NOT_FOUND, SHIFT_I18N_KEYS.NOT_FOUND, 'Trainer shift not found.');
  }
}

export class ShiftTrainerNotFoundException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, SHIFT_ERROR_CODES.TRAINER_NOT_FOUND, SHIFT_I18N_KEYS.TRAINER_NOT_FOUND, 'Trainer not found in this branch.');
  }
}

export class ShiftSubstituteNotFoundException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, SHIFT_ERROR_CODES.SUBSTITUTE_NOT_FOUND, SHIFT_I18N_KEYS.SUBSTITUTE_NOT_FOUND, 'Substitute trainer not found in this branch.');
  }
}

export class ShiftOverlapException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, SHIFT_ERROR_CODES.OVERLAP, SHIFT_I18N_KEYS.OVERLAP, 'Shift overlaps an existing active shift for this trainer.');
  }
}

export class ShiftQueryFailedException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.INTERNAL_SERVER_ERROR, SHIFT_ERROR_CODES.QUERY_FAILED, SHIFT_I18N_KEYS.QUERY_FAILED, 'Unable to load trainer schedule at this time.');
  }
}

export class ShiftMutationFailedException extends ManagerScheduleBaseException {
  constructor() {
    super(HttpStatus.INTERNAL_SERVER_ERROR, SHIFT_ERROR_CODES.MUTATION_FAILED, SHIFT_I18N_KEYS.MUTATION_FAILED, 'Unable to update trainer shift at this time.');
  }
}
