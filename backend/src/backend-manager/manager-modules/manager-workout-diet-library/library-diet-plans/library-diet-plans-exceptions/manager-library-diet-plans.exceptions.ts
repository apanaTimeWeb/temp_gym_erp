// RESPONSIBILITY: Typed HTTP exceptions for library-diet-plans carrying canonical errorCode & i18nKey (Rules 5, 6, 107).
import { HttpException, HttpStatus } from '@nestjs/common';

import {
  DIET_PLAN_ERROR_CODES,
  DIET_PLAN_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/library-diet-plans/library-diet-plans-constants/manager-library-diet-plans.constants';

class DietPlanDomainException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, message: string, errorCode: string, i18nKey: string) {
    super({ message, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

export class DietPlanUnauthenticatedException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, 'Authentication required.', DIET_PLAN_ERROR_CODES.UNAUTHENTICATED, DIET_PLAN_I18N_KEYS.UNAUTHENTICATED);
  }
}

export class DietPlanInvalidIdException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, 'Invalid diet plan identifier.', DIET_PLAN_ERROR_CODES.INVALID_ID, DIET_PLAN_I18N_KEYS.INVALID_ID);
  }
}

export class DietPlanInvalidValueException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, 'Diet plan field violates nutrition bounds.', DIET_PLAN_ERROR_CODES.INVALID_VALUE, DIET_PLAN_I18N_KEYS.INVALID_VALUE);
  }
}

export class DietPlanEmptyUpdateException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, 'At least one field must be provided to update a diet plan.', DIET_PLAN_ERROR_CODES.EMPTY_UPDATE, DIET_PLAN_I18N_KEYS.EMPTY_UPDATE);
  }
}

export class DietPlanNotFoundException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.NOT_FOUND, 'Diet plan not found.', DIET_PLAN_ERROR_CODES.NOT_FOUND, DIET_PLAN_I18N_KEYS.NOT_FOUND);
  }
}

export class DietPlanDuplicateTitleException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.CONFLICT, 'A diet plan with this name already exists.', DIET_PLAN_ERROR_CODES.DUPLICATE_TITLE, DIET_PLAN_I18N_KEYS.DUPLICATE_TITLE);
  }
}

export class DietPlanInUseException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.CONFLICT, 'Cannot delete a diet plan actively assigned to members.', DIET_PLAN_ERROR_CODES.IN_USE, DIET_PLAN_I18N_KEYS.IN_USE);
  }
}

export class DietPlanQueryFailedException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.INTERNAL_SERVER_ERROR, 'Failed to fetch diet plans.', DIET_PLAN_ERROR_CODES.QUERY_FAILED, DIET_PLAN_I18N_KEYS.QUERY_FAILED);
  }
}

export class DietPlanMutationFailedException extends DietPlanDomainException {
  constructor() {
    super(HttpStatus.INTERNAL_SERVER_ERROR, 'Failed to save diet plan.', DIET_PLAN_ERROR_CODES.MUTATION_FAILED, DIET_PLAN_I18N_KEYS.MUTATION_FAILED);
  }
}
