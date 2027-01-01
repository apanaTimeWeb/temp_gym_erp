// RESPONSIBILITY: Defines typed HttpException classes with DOMAIN.ENTITY.REASON error codes and HttpStatus enums for trainer workout plans (Rules 5, 6, 9, 64, 107).
// FLOW: Controllers / Services -> typed exceptions -> global ExceptionFilter -> canonical ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_WORKOUT_PLAN_ERROR_CODES,
  TRAINER_WORKOUT_PLAN_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-workout-plans/workout-plans-constants/trainer-coaching-workout-plans.constants';

class TrainerWorkoutPlanBaseException extends HttpException {
  constructor(status: HttpStatus, error: string, errorCode: string, message: string, messageKey: string) {
    super({ statusCode: status, error, errorCode, message, messageKey }, status);
  }
}

export class TrainerWorkoutPlanUnauthenticatedException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      ERROR_CATEGORIES.UNAUTHORIZED,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.UNAUTHENTICATED,
      TRAINER_WORKOUT_PLAN_MESSAGES.UNAUTHENTICATED,
      'TRAINER_WORKOUT_PLANS.AUTH.REQUIRED',
    );
  }
}

export class TrainerWorkoutPlanStaffMissingException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.FORBIDDEN,
      ERROR_CATEGORIES.FORBIDDEN,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.STAFF_PROFILE_MISSING,
      TRAINER_WORKOUT_PLAN_MESSAGES.STAFF_PROFILE_MISSING,
      'TRAINER_WORKOUT_PLANS.AUTH.STAFF_PROFILE_MISSING',
    );
  }
}

export class TrainerWorkoutPlanNotFoundException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.NOT_FOUND,
      TRAINER_WORKOUT_PLAN_MESSAGES.NOT_FOUND,
      'TRAINER_WORKOUT_PLANS.ITEM.NOT_FOUND',
    );
  }
}

export class TrainerWorkoutPlanDuplicateTitleException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      ERROR_CATEGORIES.CONFLICT,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.DUPLICATE_TITLE,
      TRAINER_WORKOUT_PLAN_MESSAGES.DUPLICATE_TITLE,
      'TRAINER_WORKOUT_PLANS.ITEM.DUPLICATE_TITLE',
    );
  }
}

export class TrainerWorkoutPlanInactiveException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      ERROR_CATEGORIES.CONFLICT,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.PLAN_INACTIVE,
      TRAINER_WORKOUT_PLAN_MESSAGES.PLAN_INACTIVE,
      'TRAINER_WORKOUT_PLANS.ITEM.INACTIVE',
    );
  }
}

export class TrainerWorkoutPlanInUseException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      ERROR_CATEGORIES.CONFLICT,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.PLAN_IN_USE,
      TRAINER_WORKOUT_PLAN_MESSAGES.PLAN_IN_USE,
      'TRAINER_WORKOUT_PLANS.ITEM.IN_USE',
    );
  }
}

export class TrainerWorkoutPlanEmptyUpdateException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.EMPTY_UPDATE,
      TRAINER_WORKOUT_PLAN_MESSAGES.EMPTY_UPDATE,
      'TRAINER_WORKOUT_PLANS.PAYLOAD.EMPTY_UPDATE',
    );
  }
}

export class TrainerWorkoutPlanInvalidLevelException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.INVALID_LEVEL,
      TRAINER_WORKOUT_PLAN_MESSAGES.INVALID_LEVEL,
      'TRAINER_WORKOUT_PLANS.FIELD.INVALID_LEVEL',
    );
  }
}

export class TrainerWorkoutPlanInvalidDateRangeException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.INVALID_DATE_RANGE,
      TRAINER_WORKOUT_PLAN_MESSAGES.INVALID_DATE_RANGE,
      'TRAINER_WORKOUT_PLANS.FIELD.INVALID_DATE_RANGE',
    );
  }
}

export class TrainerWorkoutPlanExercisesRequiredException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.EXERCISES_REQUIRED,
      TRAINER_WORKOUT_PLAN_MESSAGES.EXERCISES_REQUIRED,
      'TRAINER_WORKOUT_PLANS.FIELD.EXERCISES_REQUIRED',
    );
  }
}

export class TrainerWorkoutPlanMemberNotAssignedException extends TrainerWorkoutPlanBaseException {
  constructor() {
    super(
      HttpStatus.FORBIDDEN,
      ERROR_CATEGORIES.FORBIDDEN,
      TRAINER_WORKOUT_PLAN_ERROR_CODES.MEMBER_NOT_ASSIGNED,
      TRAINER_WORKOUT_PLAN_MESSAGES.MEMBER_NOT_ASSIGNED,
      'TRAINER_WORKOUT_PLANS.ASSIGN.MEMBER_NOT_ASSIGNED',
    );
  }
}
