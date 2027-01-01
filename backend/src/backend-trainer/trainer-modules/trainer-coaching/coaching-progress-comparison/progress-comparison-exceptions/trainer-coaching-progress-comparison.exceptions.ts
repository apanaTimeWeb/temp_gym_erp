// RESPONSIBILITY: Defines typed HttpException classes with DOMAIN.ENTITY.REASON codes and HttpStatus enums (Rules 5, 6, 9, 64, 107).
// FLOW: Controllers / Services -> typed exceptions -> global ExceptionFilter -> canonical ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_COMPARISON_ERROR_CODES,
  TRAINER_COMPARISON_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-progress-comparison/progress-comparison-constants/trainer-coaching-progress-comparison.constants';

class TrainerComparisonBaseException extends HttpException {
  constructor(status: HttpStatus, error: string, errorCode: string, message: string, messageKey: string) {
    super({ statusCode: status, error, errorCode, message, messageKey }, status);
  }
}

export class TrainerComparisonUnauthenticatedException extends TrainerComparisonBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED, TRAINER_COMPARISON_ERROR_CODES.UNAUTHENTICATED, TRAINER_COMPARISON_MESSAGES.UNAUTHENTICATED, 'TRAINER_COMPARISON.AUTH.REQUIRED');
  }
}

export class TrainerComparisonStaffMissingException extends TrainerComparisonBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN, TRAINER_COMPARISON_ERROR_CODES.STAFF_PROFILE_MISSING, TRAINER_COMPARISON_MESSAGES.STAFF_PROFILE_MISSING, 'TRAINER_COMPARISON.AUTH.STAFF_PROFILE_MISSING');
  }
}

export class TrainerComparisonMemberNotAssignedException extends TrainerComparisonBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN, TRAINER_COMPARISON_ERROR_CODES.MEMBER_NOT_ASSIGNED, TRAINER_COMPARISON_MESSAGES.MEMBER_NOT_ASSIGNED, 'TRAINER_COMPARISON.MEMBER.NOT_ASSIGNED');
  }
}

export class TrainerComparisonInvalidMemberIdsException extends TrainerComparisonBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, TRAINER_COMPARISON_ERROR_CODES.INVALID_MEMBER_IDS, TRAINER_COMPARISON_MESSAGES.INVALID_MEMBER_IDS, 'TRAINER_COMPARISON.FIELD.INVALID_MEMBER_IDS');
  }
}
