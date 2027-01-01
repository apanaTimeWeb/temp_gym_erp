// RESPONSIBILITY: Declares typed custom exceptions for account-security (Rules 6, 9, 54, 64, 107).
// FLOW: Services/Repositories -> typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import {
  BadRequestException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_ACCOUNT_SECURITY_ERROR_CODES,
  SUPERADMIN_ACCOUNT_SECURITY_I18N_KEYS,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-security/security-constants/superadmin-account-security.constants';

/** Thrown when current password verification fails (generic message avoids leaking account metadata). */
export class SuperadminAccountSecurityInvalidPasswordException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Current password is incorrect.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_ACCOUNT_SECURITY_ERROR_CODES.INVALID_PASSWORD,
      messageKey: SUPERADMIN_ACCOUNT_SECURITY_I18N_KEYS.INVALID_PASSWORD,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Thrown when newPassword matches currentPassword during password rotation. */
export class SuperadminAccountSecurityPasswordUnchangedException extends BadRequestException {
  constructor() {
    super({
      message: 'New password must be different from your current password.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_ACCOUNT_SECURITY_ERROR_CODES.PASSWORD_UNCHANGED,
      messageKey: SUPERADMIN_ACCOUNT_SECURITY_I18N_KEYS.PASSWORD_UNCHANGED,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when the authenticated SUPERADMIN account cannot be located or is inactive. */
export class SuperadminAccountSecurityNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Security settings could not be found for this account.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_ACCOUNT_SECURITY_ERROR_CODES.PROFILE_NOT_FOUND,
      messageKey: SUPERADMIN_ACCOUNT_SECURITY_I18N_KEYS.PROFILE_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown defensively when actor context is absent on a protected security route. */
export class SuperadminAccountSecurityUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication token is required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_ACCOUNT_SECURITY_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
