// RESPONSIBILITY: Typed HTTP exceptions for workout-plan-management carrying canonical errorCode & i18nKey (Rules 5, 6, 107).
import { HttpException, HttpStatus } from '@nestjs/common';

import {
  WORKOUT_PLAN_ERROR_CODES,
  WORKOUT_PLAN_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/workout-plan-management/workout-plan-management-constants/manager-workout-plan-management.constants';

class WorkoutPlanDomainException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, message: string, errorCode: string, i18nKey: string) {
    super({ message, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

export class WorkoutPlanUnauthenticatedException extends WorkoutPlanDomainException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, 'Authentication required.', WORKOUT_PLAN_ERROR_CODES.UNAUTHENTICATED, WORKOUT_PLAN_I18N_KEYS.UNAUTHENTICATED);
  }
}

export class WorkoutPlanInvalidIdException extends WorkoutPlanDomainException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, 'Invalid workout plan identifier.', WORKOUT_PLAN_ERROR_CODES.INVALID_ID, WORKOUT_PLAN_I18N_KEYS.INVALID_ID);
  }
}

export class WorkoutPlanEmptyUpdateException extends WorkoutPlanDomainException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, 'At least one field must be provided to update a workout plan.', WORKOUT_PLAN_ERROR_CODES.EMPTY_UPDATE, WORKOUT_PLAN_I18N_KEYS.EMPTY_UPDATE);
  }
}

export class WorkoutPlanNotFoundException extends WorkoutPlanDomainException {
  constructor() {
    super(HttpStatus.NOT_FOUND, 'Workout plan not found.', WORKOUT_PLAN_ERROR_CODES.NOT_FOUND, WORKOUT_PLAN_I18N_KEYS.NOT_FOUND);
  }
}

export class WorkoutPlanDuplicateTitleException extends WorkoutPlanDomainException {
  constructor() {
    super(HttpStatus.CONFLICT, 'A workout plan with this name already exists.', WORKOUT_PLAN_ERROR_CODES.DUPLICATE_TITLE, WORKOUT_PLAN_I18N_KEYS.DUPLICATE_TITLE);
  }
}

export class WorkoutPlanInUseException extends WorkoutPlanDomainException {
  constructor() {
    super(HttpStatus.CONFLICT, 'Cannot delete a workout plan actively assigned to members.', WORKOUT_PLAN_ERROR_CODES.IN_USE, WORKOUT_PLAN_I18N_KEYS.IN_USE);
  }
}

export class WorkoutPlanQueryFailedException extends WorkoutPlanDomainException {
  constructor() {
    super(HttpStatus.INTERNAL_SERVER_ERROR, 'Failed to fetch workout plans.', WORKOUT_PLAN_ERROR_CODES.QUERY_FAILED, WORKOUT_PLAN_I18N_KEYS.QUERY_FAILED);
  }
}

export class WorkoutPlanMutationFailedException extends WorkoutPlanDomainException {
  constructor() {
    super(HttpStatus.INTERNAL_SERVER_ERROR, 'Failed to save workout plan.', WORKOUT_PLAN_ERROR_CODES.MUTATION_FAILED, WORKOUT_PLAN_I18N_KEYS.MUTATION_FAILED);
  }
}
