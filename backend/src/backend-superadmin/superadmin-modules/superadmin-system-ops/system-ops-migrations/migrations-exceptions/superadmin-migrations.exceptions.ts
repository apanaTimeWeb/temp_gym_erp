// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for system-ops-migrations (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { ConflictException, HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_MIGRATIONS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-migrations/migrations-constants/superadmin-migrations.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminMigrationsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.system_ops_migrations.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_MIGRATIONS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when no active tenant gyms exist to queue a rollout against (Rule 113 honest refusal). */
export class SuperadminMigrationNoActiveTenantsException extends ConflictException {
  constructor() {
    super({
      message: 'No active tenant databases are available for schema rollout.',
      messageKey: 'errors.system_ops_migrations.noActiveTenants',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_MIGRATIONS_ERROR_CODES.NO_ACTIVE_TENANTS,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when all active gyms already have a PENDING or RUNNING rollout for the requested version. */
export class SuperadminMigrationAlreadyQueuedException extends ConflictException {
  constructor(version: string) {
    super({
      message: `Schema rollout "${version}" is already queued or running for all active tenants.`,
      messageKey: 'errors.system_ops_migrations.alreadyQueued',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_MIGRATIONS_ERROR_CODES.ALREADY_QUEUED,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}
