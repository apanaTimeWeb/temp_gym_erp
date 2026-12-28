// RESPONSIBILITY: Typed HTTP exceptions for assigned-workout-plans carrying canonical errorCode & i18nKey (Rules 5, 6, 107).
import { HttpException, HttpStatus } from '@nestjs/common';

import {
  ASSIGNED_WORKOUT_PLANS_ERROR_CODES,
  ASSIGNED_WORKOUT_PLANS_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/assigned-workout-plans/assigned-workout-plans-constants/manager-assigned-workout-plans.constants';

class AssignedWorkoutPlansDomainException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, message: string, errorCode: string, i18nKey: string) {
    super({ message, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

export class AssignedWorkoutPlansUnauthenticatedException extends AssignedWorkoutPlansDomainException {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      'Authentication required.',
      ASSIGNED_WORKOUT_PLANS_ERROR_CODES.UNAUTHENTICATED,
      ASSIGNED_WORKOUT_PLANS_I18N_KEYS.UNAUTHENTICATED,
    );
  }
}

export class AssignedWorkoutPlansQueryFailedException extends AssignedWorkoutPlansDomainException {
  constructor() {
    super(
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Failed to fetch assigned workout plans.',
      ASSIGNED_WORKOUT_PLANS_ERROR_CODES.QUERY_FAILED,
      ASSIGNED_WORKOUT_PLANS_I18N_KEYS.QUERY_FAILED,
    );
  }
}
