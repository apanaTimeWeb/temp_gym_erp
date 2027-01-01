// RESPONSIBILITY: Domain-typed HTTP exceptions for operations-leave-requests with stable errorCode & i18n keys (Rules 5, 6, 9, 107).
// FLOW: Controllers/Services/Domain -> typed HttpException -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { TRAINER_LEAVE_ERROR_CODES } from '@/backend-trainer/trainer-modules/trainer-operations/operations-leave-requests/leave-requests-constants/trainer-operations-leave-requests.constants';

class TrainerLeaveBaseException extends HttpException {
  constructor(status: HttpStatus, errorCode: string, error: string, message: string, i18nKey: string) {
    super({ statusCode: status, errorCode, error, message, i18nKey }, status);
  }
}

export class TrainerLeaveUnauthenticatedException extends TrainerLeaveBaseException {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      TRAINER_LEAVE_ERROR_CODES.UNAUTHENTICATED,
      ERROR_CATEGORIES.UNAUTHORIZED,
      'Authentication is required to manage leave requests.',
      'trainer-operations-leave-requests-errors.UNAUTHENTICATED',
    );
  }
}

export class TrainerLeaveStaffMissingException extends TrainerLeaveBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      TRAINER_LEAVE_ERROR_CODES.STAFF_MISSING,
      ERROR_CATEGORIES.NOT_FOUND,
      'Trainer staff profile was not found for this gym.',
      'trainer-operations-leave-requests-errors.STAFF_MISSING',
    );
  }
}

export class TrainerLeaveInvalidDateRangeException extends TrainerLeaveBaseException {
  constructor(message = 'Leave end date must be greater than or equal to start date.') {
    super(
      HttpStatus.BAD_REQUEST,
      TRAINER_LEAVE_ERROR_CODES.INVALID_DATE_RANGE,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      message,
      'trainer-operations-leave-requests-errors.INVALID_DATE_RANGE',
    );
  }
}

export class TrainerLeaveOverlapException extends TrainerLeaveBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      TRAINER_LEAVE_ERROR_CODES.DATE_OVERLAP,
      ERROR_CATEGORIES.CONFLICT,
      'An active leave request already overlaps the selected dates.',
      'trainer-operations-leave-requests-errors.DATE_OVERLAP',
    );
  }
}

export class TrainerLeaveNotFoundException extends TrainerLeaveBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      TRAINER_LEAVE_ERROR_CODES.LEAVE_NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
      'Leave request was not found.',
      'trainer-operations-leave-requests-errors.LEAVE_NOT_FOUND',
    );
  }
}

export class TrainerLeaveForbiddenException extends TrainerLeaveBaseException {
  constructor() {
    super(
      HttpStatus.FORBIDDEN,
      TRAINER_LEAVE_ERROR_CODES.FORBIDDEN_LEAVE,
      ERROR_CATEGORIES.FORBIDDEN,
      'You can only withdraw your own leave requests.',
      'trainer-operations-leave-requests-errors.FORBIDDEN_LEAVE',
    );
  }
}

export class TrainerLeaveCannotWithdrawException extends TrainerLeaveBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      TRAINER_LEAVE_ERROR_CODES.CANNOT_WITHDRAW,
      ERROR_CATEGORIES.CONFLICT,
      'Only pending leave requests can be withdrawn.',
      'trainer-operations-leave-requests-errors.CANNOT_WITHDRAW',
    );
  }
}
