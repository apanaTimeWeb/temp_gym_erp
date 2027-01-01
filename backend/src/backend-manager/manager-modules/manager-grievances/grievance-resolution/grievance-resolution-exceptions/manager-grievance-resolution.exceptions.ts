// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw ManagerGrievance*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { GRIEVANCE_ERROR_CODES } from '@/backend-manager/manager-modules/manager-grievances/grievance-resolution/grievance-resolution-constants/manager-grievance-resolution.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class GrievanceDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class GrievanceUnauthenticatedException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access grievances.',
      HttpStatus.UNAUTHORIZED,
      'errors.grievance_resolution.unauthenticated',
    );
  }
}

export class GrievanceInvalidIdException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.INVALID_ID,
      'Provided grievance identifier is not a valid UUID.',
      HttpStatus.BAD_REQUEST,
      'errors.grievance_resolution.invalid_id',
    );
  }
}

export class GrievanceEmptyUpdateException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.EMPTY_UPDATE,
      'At least one grievance field must be provided for update.',
      HttpStatus.BAD_REQUEST,
      'errors.grievance_resolution.empty_update',
    );
  }
}

export class GrievanceInvalidDateRangeException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.INVALID_DATE_RANGE,
      'startDate must be less than or equal to endDate.',
      HttpStatus.BAD_REQUEST,
      'errors.grievance_resolution.invalid_date_range',
    );
  }
}

export class GrievanceNotFoundException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.NOT_FOUND,
      'The requested grievance ticket was not found.',
      HttpStatus.NOT_FOUND,
      'errors.grievance_resolution.not_found',
    );
  }
}

export class GrievanceMemberNotFoundException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.MEMBER_NOT_FOUND,
      'The referenced member does not exist in this branch.',
      HttpStatus.NOT_FOUND,
      'errors.grievance_resolution.member_not_found',
    );
  }
}

export class GrievanceAlreadyClosedException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.ALREADY_CLOSED,
      'This grievance ticket is already resolved or closed.',
      HttpStatus.CONFLICT,
      'errors.grievance_resolution.already_closed',
    );
  }
}

export class GrievanceInvalidStatusTransitionException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.INVALID_STATUS_TRANSITION,
      'The requested grievance status transition is not allowed.',
      HttpStatus.CONFLICT,
      'errors.grievance_resolution.invalid_status_transition',
    );
  }
}

export class GrievanceQueryFailedException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.QUERY_FAILED,
      'Unable to load grievance records right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.grievance_resolution.query_failed',
    );
  }
}

export class GrievanceMutationFailedException extends GrievanceDomainException {
  constructor() {
    super(
      GRIEVANCE_ERROR_CODES.MUTATION_FAILED,
      'Unable to save grievance changes right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.grievance_resolution.mutation_failed',
    );
  }
}
