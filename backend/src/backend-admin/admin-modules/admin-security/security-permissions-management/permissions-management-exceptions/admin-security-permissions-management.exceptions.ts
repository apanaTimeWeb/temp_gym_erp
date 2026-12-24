// RESPONSIBILITY: Defines typed HttpException subclasses using HttpStatus enum and 3-part error codes (Rules 28, 64, 94).
// FLOW: Controllers/Services -> typed exceptions -> GlobalExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  ForbiddenException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  PERMISSIONS_ERROR_CODES,
  PERMISSIONS_I18N_KEYS,
} from '@/backend-admin/admin-modules/admin-security/security-permissions-management/permissions-management-constants/admin-security-permissions-management.constants';

/** Thrown when actor context is absent (HTTP 401). */
export class AdminPermissionsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required to manage permissions.',
      messageKey: PERMISSIONS_I18N_KEYS.UNAUTHENTICATED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: PERMISSIONS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Thrown when staffId path parameter is not a valid UUID (HTTP 400). */
export class AdminPermissionsInvalidStaffIdException extends BadRequestException {
  constructor() {
    super({
      message: 'Staff identifier must be a valid UUID.',
      messageKey: PERMISSIONS_I18N_KEYS.INVALID_STAFF_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PERMISSIONS_ERROR_CODES.INVALID_STAFF_ID,
      statusCode: HttpStatus.BAD_REQUEST,
      validationErrors: [{ field: 'staffId', message: 'Staff ID must be a valid UUID.' }],
    });
  }
}

/** Thrown when target staff member is absent or belongs to a different gym (HTTP 404). */
export class AdminPermissionsStaffNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Staff member was not found for this gym.',
      messageKey: PERMISSIONS_I18N_KEYS.STAFF_NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: PERMISSIONS_ERROR_CODES.STAFF_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown when an admin attempts to alter or reset their own permissions (HTTP 403 — ISSUE-230 guard). */
export class AdminPermissionsSelfModificationForbiddenException extends ForbiddenException {
  constructor() {
    super({
      message: 'Administrators cannot modify or reset their own permissions.',
      messageKey: PERMISSIONS_I18N_KEYS.SELF_MODIFICATION_FORBIDDEN,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: PERMISSIONS_ERROR_CODES.SELF_MODIFICATION_FORBIDDEN,
      statusCode: HttpStatus.FORBIDDEN,
    });
  }
}

/** Thrown when targeting a protected role such as ADMIN or SUPERADMIN (HTTP 403). */
export class AdminPermissionsProtectedRoleException extends ForbiddenException {
  constructor() {
    super({
      message: 'Permissions for protected administrative roles cannot be overridden here.',
      messageKey: PERMISSIONS_I18N_KEYS.PROTECTED_ROLE_FORBIDDEN,
      error: ERROR_CATEGORIES.FORBIDDEN,
      errorCode: PERMISSIONS_ERROR_CODES.PROTECTED_ROLE_FORBIDDEN,
      statusCode: HttpStatus.FORBIDDEN,
    });
  }
}

/** Thrown when a permission key is outside the supported 19-key catalog (HTTP 400). */
export class AdminPermissionsUnsupportedKeyException extends BadRequestException {
  constructor() {
    super({
      message: 'Permission is not part of the supported catalog.',
      messageKey: PERMISSIONS_I18N_KEYS.UNSUPPORTED_PERMISSION,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PERMISSIONS_ERROR_CODES.UNSUPPORTED_PERMISSION,
      statusCode: HttpStatus.BAD_REQUEST,
      validationErrors: [
        { field: 'permission', message: 'Permission is not part of the supported catalog.' },
      ],
    });
  }
}

/** Thrown when reading permission matrices or overrides fails unexpectedly (HTTP 500). */
export class AdminPermissionsQueryFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Unable to load permissions data at this time.',
      messageKey: PERMISSIONS_I18N_KEYS.QUERY_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: PERMISSIONS_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

/** Thrown when mutating or resetting staff permissions fails unexpectedly (HTTP 500). */
export class AdminPermissionsUpdateFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Unable to update staff permissions at this time.',
      messageKey: PERMISSIONS_I18N_KEYS.UPDATE_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: PERMISSIONS_ERROR_CODES.UPDATE_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}
