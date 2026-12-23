// RESPONSIBILITY: Declares typed custom exceptions for account-profile-overview (Rules 6, 9, 64, 107).
// FLOW: Services/Repositories -> typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import {
  BadRequestException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_ACCOUNT_PROFILE_ERROR_CODES,
  SUPERADMIN_ACCOUNT_PROFILE_I18N_KEYS,
} from '@/backend-superadmin/superadmin-modules/superadmin-account/account-profile-overview/profile-overview-constants/superadmin-account-profile-overview.constants';

/** Thrown when the authenticated SUPERADMIN profile cannot be located or is inactive. */
export class SuperadminAccountProfileNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Superadmin profile could not be found.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_ACCOUNT_PROFILE_ERROR_CODES.NOT_FOUND,
      messageKey: SUPERADMIN_ACCOUNT_PROFILE_I18N_KEYS.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown when sanitized display name falls below the 2-character minimum. */
export class SuperadminAccountProfileInvalidNameException extends BadRequestException {
  constructor() {
    super({
      message: 'Name must contain at least 2 printable characters.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_ACCOUNT_PROFILE_ERROR_CODES.INVALID_NAME,
      messageKey: SUPERADMIN_ACCOUNT_PROFILE_I18N_KEYS.INVALID_NAME,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when normalized phone digit count falls outside the 10-15 digit range. */
export class SuperadminAccountProfileInvalidPhoneException extends BadRequestException {
  constructor() {
    super({
      message: 'Enter a phone number containing 10 to 15 digits.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_ACCOUNT_PROFILE_ERROR_CODES.INVALID_PHONE,
      messageKey: SUPERADMIN_ACCOUNT_PROFILE_I18N_KEYS.INVALID_PHONE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown defensively when actor context is missing on a protected profile route. */
export class SuperadminAccountProfileUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication token is required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_ACCOUNT_PROFILE_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
