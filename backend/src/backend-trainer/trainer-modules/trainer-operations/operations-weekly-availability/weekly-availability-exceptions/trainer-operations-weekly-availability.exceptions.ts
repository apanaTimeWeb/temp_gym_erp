// RESPONSIBILITY: Defines typed HttpException classes with DOMAIN.ENTITY.REASON codes, ERROR_CATEGORIES, and HttpStatus enums (Rules 5, 6, 9, 64, 107).
// FLOW: Controllers / Services -> typed exceptions -> global ExceptionFilter -> canonical ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_AVAILABILITY_ERROR_CODES,
  TRAINER_AVAILABILITY_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-operations/operations-weekly-availability/weekly-availability-constants/trainer-operations-weekly-availability.constants';

class TrainerAvailabilityBaseException extends HttpException {
  constructor(status: HttpStatus, errorCode: string, error: string, message: string, messageKey: string) {
    super({ statusCode: status, errorCode, error, message, messageKey }, status);
  }
}

export class TrainerAvailabilityUnauthenticatedException extends TrainerAvailabilityBaseException {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      TRAINER_AVAILABILITY_ERROR_CODES.UNAUTHENTICATED,
      ERROR_CATEGORIES.UNAUTHORIZED,
      TRAINER_AVAILABILITY_MESSAGES.UNAUTHENTICATED,
      'TRAINER_AVAILABILITY.AUTH.REQUIRED',
    );
  }
}

export class TrainerAvailabilityStaffMissingException extends TrainerAvailabilityBaseException {
  constructor() {
    super(
      HttpStatus.FORBIDDEN,
      TRAINER_AVAILABILITY_ERROR_CODES.STAFF_PROFILE_MISSING,
      ERROR_CATEGORIES.FORBIDDEN,
      TRAINER_AVAILABILITY_MESSAGES.STAFF_PROFILE_MISSING,
      'TRAINER_AVAILABILITY.AUTH.STAFF_PROFILE_MISSING',
    );
  }
}

export class TrainerAvailabilityInvalidDaysException extends TrainerAvailabilityBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      TRAINER_AVAILABILITY_ERROR_CODES.INVALID_DAYS,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      TRAINER_AVAILABILITY_MESSAGES.INVALID_DAYS,
      'TRAINER_AVAILABILITY.FIELD.INVALID_DAYS',
    );
  }
}

export class TrainerAvailabilityInvalidTimeRangeException extends TrainerAvailabilityBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      TRAINER_AVAILABILITY_ERROR_CODES.INVALID_TIME_RANGE,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      TRAINER_AVAILABILITY_MESSAGES.INVALID_TIME_RANGE,
      'TRAINER_AVAILABILITY.FIELD.INVALID_TIME_RANGE',
    );
  }
}
