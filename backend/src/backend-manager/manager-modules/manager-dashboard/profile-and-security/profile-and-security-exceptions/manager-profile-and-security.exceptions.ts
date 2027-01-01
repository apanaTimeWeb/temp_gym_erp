// RESPONSIBILITY: Typed HTTP exceptions for manager profile-and-security with canonical errorCode & i18n keys (Rules 5, 6, 107).
// FLOW: Controllers/Services/Repos -> throw ManagerProfile*Exception -> ValidationExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { MANAGER_PROFILE_ERROR_CODES } from '@/backend-manager/manager-modules/manager-dashboard/profile-and-security/profile-and-security-constants/manager-profile-and-security.constants';

/** Thrown when request lacks an authenticated actor context. */
export class ManagerProfileUnauthenticatedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Authentication is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: MANAGER_PROFILE_ERROR_CODES.UNAUTHENTICATED,
        i18nKey: 'errors.unauthenticated',
        statusCode: HttpStatus.UNAUTHORIZED,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when the authenticated manager account or active membership is missing. */
export class ManagerProfileNotFoundException extends HttpException {
  constructor() {
    super(
      {
        message: 'Manager profile account was not found.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: MANAGER_PROFILE_ERROR_CODES.NOT_FOUND,
        i18nKey: 'errors.accountNotFound',
        statusCode: HttpStatus.NOT_FOUND,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

/** Thrown when sanitized display name falls below minimum length. */
export class ManagerProfileInvalidNameException extends HttpException {
  constructor() {
    super(
      {
        message: 'Full name must contain at least 2 valid characters.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_PROFILE_ERROR_CODES.INVALID_NAME,
        i18nKey: 'errors.invalidName',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when normalized phone number violates MASTER_DB.users varchar(20) bounds. */
export class ManagerProfileInvalidPhoneException extends HttpException {
  constructor() {
    super(
      {
        message: 'Phone number must contain between 7 and 20 valid characters.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_PROFILE_ERROR_CODES.INVALID_PHONE,
        i18nKey: 'errors.invalidPhone',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when supplied currentPassword fails constant-time scrypt verification. */
export class ManagerProfileInvalidPasswordException extends HttpException {
  constructor() {
    super(
      {
        message: 'Current password is incorrect.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: MANAGER_PROFILE_ERROR_CODES.INVALID_CURRENT_PASSWORD,
        i18nKey: 'errors.invalidCurrentPassword',
        statusCode: HttpStatus.UNAUTHORIZED,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when newPassword and confirmPassword do not match. */
export class ManagerProfilePasswordMismatchException extends HttpException {
  constructor() {
    super(
      {
        message: 'New password and confirmation do not match.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_PROFILE_ERROR_CODES.PASSWORD_MISMATCH,
        i18nKey: 'errors.passwordMismatch',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when newPassword equals currentPassword. */
export class ManagerProfilePasswordUnchangedException extends HttpException {
  constructor() {
    super(
      {
        message: 'New password must be different from your current password.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_PROFILE_ERROR_CODES.PASSWORD_UNCHANGED,
        i18nKey: 'errors.passwordUnchanged',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when an unexpected database failure occurs during profile read/lookup. */
export class ManagerProfileQueryFailedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Unable to load manager profile right now.',
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: MANAGER_PROFILE_ERROR_CODES.QUERY_FAILED,
        i18nKey: 'errors.queryFailed',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
