// RESPONSIBILITY: Domain exceptions for superadmin team-management (Rule 64).
// FLOW: Orchestrator -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_TEAM_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-team/team-management/management-constants/superadmin-team-management.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminTeamUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.team_management.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_TEAM_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when duplicate alert names appear inside a single alert preference update request. */
export class SuperadminTeamDuplicateAlertException extends BadRequestException {
  constructor(alertName: string) {
    super({
      message: `Duplicate alert preference name "${alertName}" is not allowed.`,
      messageKey: 'errors.team_management.duplicateAlertName',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_TEAM_ERROR_CODES.DUPLICATE_ALERT_NAME,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when updating a non-existent alert preference name. */
export class SuperadminTeamAlertNotFoundException extends NotFoundException {
  constructor(alertName: string) {
    super({
      message: `Alert preference "${alertName}" was not found.`,
      messageKey: 'errors.team_management.alertNotFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_TEAM_ERROR_CODES.ALERT_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}
