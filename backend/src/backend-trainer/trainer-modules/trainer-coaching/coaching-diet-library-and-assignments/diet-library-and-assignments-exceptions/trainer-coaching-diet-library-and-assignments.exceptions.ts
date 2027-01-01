// RESPONSIBILITY: Defines typed HttpException classes with DOMAIN.ENTITY.REASON codes and HttpStatus enums (Rules 5, 6, 9, 64, 107).
// FLOW: Controllers / Services -> typed exceptions -> global ExceptionFilter -> canonical ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_DIET_ERROR_CODES,
  TRAINER_DIET_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-diet-library-and-assignments/diet-library-and-assignments-constants/trainer-coaching-diet-library-and-assignments.constants';

class TrainerDietBaseException extends HttpException {
  constructor(status: HttpStatus, error: string, errorCode: string, message: string, messageKey: string) {
    super({ statusCode: status, error, errorCode, message, messageKey }, status);
  }
}

export class TrainerDietUnauthenticatedException extends TrainerDietBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED, TRAINER_DIET_ERROR_CODES.UNAUTHENTICATED, TRAINER_DIET_MESSAGES.UNAUTHENTICATED, 'TRAINER_DIET_PLANS.AUTH.REQUIRED');
  }
}

export class TrainerDietStaffMissingException extends TrainerDietBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN, TRAINER_DIET_ERROR_CODES.STAFF_PROFILE_MISSING, TRAINER_DIET_MESSAGES.STAFF_PROFILE_MISSING, 'TRAINER_DIET_PLANS.AUTH.STAFF_PROFILE_MISSING');
  }
}

export class TrainerDietNotFoundException extends TrainerDietBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, TRAINER_DIET_ERROR_CODES.NOT_FOUND, TRAINER_DIET_MESSAGES.NOT_FOUND, 'TRAINER_DIET_PLANS.ITEM.NOT_FOUND');
  }
}

export class TrainerDietDuplicateTitleException extends TrainerDietBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, TRAINER_DIET_ERROR_CODES.DUPLICATE_TITLE, TRAINER_DIET_MESSAGES.DUPLICATE_TITLE, 'TRAINER_DIET_PLANS.ITEM.DUPLICATE_TITLE');
  }
}

export class TrainerDietInactiveException extends TrainerDietBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, TRAINER_DIET_ERROR_CODES.PLAN_INACTIVE, TRAINER_DIET_MESSAGES.PLAN_INACTIVE, 'TRAINER_DIET_PLANS.ITEM.INACTIVE');
  }
}

export class TrainerDietAlreadyDeletionRequestedException extends TrainerDietBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, TRAINER_DIET_ERROR_CODES.ALREADY_DELETION_REQUESTED, TRAINER_DIET_MESSAGES.ALREADY_DELETION_REQUESTED, 'TRAINER_DIET_PLANS.ITEM.DELETION_ALREADY_REQUESTED');
  }
}

export class TrainerDietMemberNotAssignedException extends TrainerDietBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN, TRAINER_DIET_ERROR_CODES.MEMBER_NOT_ASSIGNED, TRAINER_DIET_MESSAGES.MEMBER_NOT_ASSIGNED, 'TRAINER_DIET_PLANS.ASSIGN.MEMBER_NOT_ASSIGNED');
  }
}

export class TrainerDietEmptyUpdateException extends TrainerDietBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, TRAINER_DIET_ERROR_CODES.EMPTY_UPDATE, TRAINER_DIET_MESSAGES.EMPTY_UPDATE, 'TRAINER_DIET_PLANS.PAYLOAD.EMPTY_UPDATE');
  }
}
