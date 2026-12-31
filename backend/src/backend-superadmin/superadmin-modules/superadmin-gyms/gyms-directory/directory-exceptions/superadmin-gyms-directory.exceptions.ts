// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for gyms-directory (Rules 6, 9, 64, 107).
// FLOW: Controller/Orchestrator -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  ConflictException,
  GoneException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_GYMS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminGymUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.gyms_directory.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_GYMS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when a requested gym UUID does not exist or is soft-deleted. */
export class SuperadminGymNotFoundException extends NotFoundException {
  constructor(gymId: string) {
    super({
      message: `Gym tenant "${gymId}" was not found.`,
      messageKey: 'errors.gyms_directory.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_GYMS_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when gym slug, code, or tenant database name collides with an active tenant. */
export class SuperadminGymDuplicateException extends ConflictException {
  constructor(detail: string) {
    super({
      message: detail,
      messageKey: 'errors.gyms_directory.duplicateIdentifier',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_GYMS_ERROR_CODES.DUPLICATE_IDENTIFIER,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when a provisioning transition violates the Rule 39 state machine. */
export class SuperadminGymInvalidTransitionException extends ConflictException {
  constructor(fromStatus: string, toStatus: string) {
    super({
      message: `Invalid provisioning transition from ${fromStatus} to ${toStatus}.`,
      messageKey: 'errors.gyms_directory.invalidTransition',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_GYMS_ERROR_CODES.INVALID_TRANSITION,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when a derived or requested tenant DB identifier violates the safe identifier allowlist. */
export class SuperadminGymInvalidDbNameException extends BadRequestException {
  constructor() {
    super({
      message: 'Derived tenant database name must match /^[a-z][a-z0-9_]{2,62}$/.',
      messageKey: 'errors.gyms_directory.invalidDbName',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_GYMS_ERROR_CODES.INVALID_DB_NAME,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when impersonating a gym that has no active ADMIN user account in MASTER_DB. */
export class SuperadminGymAdminNotFoundException extends NotFoundException {
  constructor(gymId: string) {
    super({
      message: `No active admin user found for gym "${gymId}".`,
      messageKey: 'errors.gyms_directory.adminNotFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_GYMS_ERROR_CODES.ADMIN_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when replaying an idempotent impersonation request for an ended or expired ghost session (F-002). */
export class SuperadminGymImpersonationExpiredException extends GoneException {
  constructor() {
    super({
      message: 'This ghost-login impersonation session has already ended or expired.',
      messageKey: 'errors.gyms_directory.impersonationExpired',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_GYMS_ERROR_CODES.IMPERSONATION_SESSION_EXPIRED,
      statusCode: HttpStatus.GONE,
    });
  }
}
