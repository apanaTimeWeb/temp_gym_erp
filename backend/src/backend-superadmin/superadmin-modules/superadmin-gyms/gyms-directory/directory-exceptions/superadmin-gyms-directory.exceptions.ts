// RESPONSIBILITY: Domain exceptions with 3-part error codes for superadmin gyms-directory (Rule 64).
// FLOW: Orchestrator -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_GYMS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-directory/directory-constants/superadmin-gyms-directory.constants';

/** Raised when a requested gym UUID does not exist or is soft-deleted. */
export class SuperadminGymNotFoundException extends NotFoundException {
  constructor(gymId: string) {
    super({
      message: `Gym tenant "${gymId}" was not found.`,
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
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_GYMS_ERROR_CODES.INVALID_DB_NAME,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
