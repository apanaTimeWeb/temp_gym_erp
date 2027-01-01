// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for backups (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_BACKUPS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-backups/backups-constants/superadmin-backups.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminBackupsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.system_ops_backups.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_BACKUPS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested backup snapshot UUID does not exist or is soft-deleted. */
export class SuperadminBackupNotFoundException extends NotFoundException {
  constructor(backupId: string) {
    super({
      message: `Backup snapshot "${backupId}" was not found.`,
      messageKey: 'errors.system_ops_backups.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_BACKUPS_ERROR_CODES.SNAPSHOT_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised honestly when a backup archive is not yet completed/uploaded to private S3 storage. */
export class SuperadminBackupArtifactUnavailableException extends NotFoundException {
  constructor() {
    super({
      message: 'Backup archive is not yet available in private storage.',
      messageKey: 'errors.system_ops_backups.artifactUnavailable',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_BACKUPS_ERROR_CODES.ARTIFACT_NOT_AVAILABLE,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when attempting to restore a snapshot whose status is not COMPLETED. */
export class SuperadminBackupRestoreNotReadyException extends ConflictException {
  constructor() {
    super({
      message: 'Only completed backup snapshots can be queued for restore.',
      messageKey: 'errors.system_ops_backups.restoreNotReady',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_BACKUPS_ERROR_CODES.RESTORE_NOT_READY,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when cronExpression does not satisfy the 5-field numeric cron subset. */
export class SuperadminBackupInvalidCronException extends BadRequestException {
  constructor() {
    super({
      message: 'Enter a valid five-field numeric cron expression (e.g. 0 2 * * *).',
      messageKey: 'errors.system_ops_backups.invalidCron',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_BACKUPS_ERROR_CODES.INVALID_CRON,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
