// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for system-ops-jobs (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_JOBS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-jobs/jobs-constants/superadmin-jobs.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminJobsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.system_ops_jobs.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_JOBS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested job UUID does not exist in MASTER_DB.events_outbox. */
export class SuperadminJobNotFoundException extends NotFoundException {
  constructor(jobId: string) {
    super({
      message: `Background job "${jobId}" was not found.`,
      messageKey: 'errors.system_ops_jobs.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_JOBS_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when a requested state transition is unsafe (e.g. deleting PENDING or retrying PUBLISHED). */
export class SuperadminJobInvalidStateException extends ConflictException {
  constructor(message: string) {
    super({
      message,
      messageKey: 'errors.system_ops_jobs.invalidState',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_JOBS_ERROR_CODES.INVALID_STATE,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}
