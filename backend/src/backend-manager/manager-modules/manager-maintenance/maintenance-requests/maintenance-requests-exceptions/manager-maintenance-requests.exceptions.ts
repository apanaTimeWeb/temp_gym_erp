// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw Maintenance*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { MAINTENANCE_ERROR_CODES } from '@/backend-manager/manager-modules/manager-maintenance/maintenance-requests/maintenance-requests-constants/manager-maintenance-requests.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class MaintenanceDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class MaintenanceUnauthenticatedException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access maintenance requests.',
      HttpStatus.UNAUTHORIZED,
      'errors.maintenance_requests.unauthenticated',
    );
  }
}

export class MaintenanceInvalidIdException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.INVALID_ID,
      'Provided maintenance ticket identifier is not a valid UUID.',
      HttpStatus.BAD_REQUEST,
      'errors.maintenance_requests.invalid_id',
    );
  }
}

export class MaintenanceEmptyUpdateException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.EMPTY_UPDATE,
      'At least one maintenance field must be provided for update.',
      HttpStatus.BAD_REQUEST,
      'errors.maintenance_requests.empty_update',
    );
  }
}

export class MaintenanceInvalidDateRangeException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.INVALID_DATE_RANGE,
      'startDate must be less than or equal to endDate.',
      HttpStatus.BAD_REQUEST,
      'errors.maintenance_requests.invalid_date_range',
    );
  }
}

export class MaintenanceCostMismatchException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.COST_MISMATCH,
      'estimatedCost and estimatedCostMinor must match when both are provided.',
      HttpStatus.BAD_REQUEST,
      'errors.maintenance_requests.cost_mismatch',
    );
  }
}

export class MaintenanceNotFoundException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.NOT_FOUND,
      'The requested maintenance ticket was not found.',
      HttpStatus.NOT_FOUND,
      'errors.maintenance_requests.not_found',
    );
  }
}

export class MaintenanceAlreadyResolvedException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.ALREADY_RESOLVED,
      'This maintenance ticket is already resolved, completed, or cancelled.',
      HttpStatus.CONFLICT,
      'errors.maintenance_requests.already_resolved',
    );
  }
}

export class MaintenanceInvalidStatusTransitionException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.INVALID_STATUS_TRANSITION,
      'The requested maintenance status transition is not allowed.',
      HttpStatus.CONFLICT,
      'errors.maintenance_requests.invalid_status_transition',
    );
  }
}

export class MaintenanceQueryFailedException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.QUERY_FAILED,
      'Unable to load maintenance requests right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.maintenance_requests.query_failed',
    );
  }
}

export class MaintenanceMutationFailedException extends MaintenanceDomainException {
  constructor() {
    super(
      MAINTENANCE_ERROR_CODES.MUTATION_FAILED,
      'Unable to save maintenance ticket changes right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.maintenance_requests.mutation_failed',
    );
  }
}
