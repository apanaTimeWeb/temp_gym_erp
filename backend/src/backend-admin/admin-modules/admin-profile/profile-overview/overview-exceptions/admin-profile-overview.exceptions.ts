// RESPONSIBILITY: Typed HTTP exceptions with stable ADMIN_PROFILE.* error codes using HttpStatus enums (Gate 7).
// FLOW: Service/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  ADMIN_PROFILE_ERROR_CODES,
  ADMIN_PROFILE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-profile/profile-overview/overview-constants/admin-profile-overview.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class AdminProfileUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(err(ADMIN_PROFILE_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, ADMIN_PROFILE_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED));
  }
}

export class AdminProfileNotFoundException extends NotFoundException {
  constructor() {
    super(err(ADMIN_PROFILE_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, ADMIN_PROFILE_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND));
  }
}

export class AdminProfileInvalidPhoneException extends BadRequestException {
  constructor() {
    super(err(ADMIN_PROFILE_MESSAGES.ERR_INVALID_PHONE, ERROR_CATEGORIES.VALIDATION_ERROR, ADMIN_PROFILE_ERROR_CODES.INVALID_PHONE, HttpStatus.BAD_REQUEST));
  }
}

export class AdminProfileInvalidPasswordException extends BadRequestException {
  constructor() {
    super(err(ADMIN_PROFILE_MESSAGES.ERR_INVALID_PASSWORD, ERROR_CATEGORIES.VALIDATION_ERROR, ADMIN_PROFILE_ERROR_CODES.INVALID_PASSWORD, HttpStatus.BAD_REQUEST));
  }
}

export class AdminProfilePasswordMismatchException extends BadRequestException {
  constructor() {
    super(err(ADMIN_PROFILE_MESSAGES.ERR_PASSWORD_MISMATCH, ERROR_CATEGORIES.VALIDATION_ERROR, ADMIN_PROFILE_ERROR_CODES.PASSWORD_MISMATCH, HttpStatus.BAD_REQUEST));
  }
}

export class AdminProfilePasswordUnchangedException extends BadRequestException {
  constructor() {
    super(err(ADMIN_PROFILE_MESSAGES.ERR_PASSWORD_UNCHANGED, ERROR_CATEGORIES.VALIDATION_ERROR, ADMIN_PROFILE_ERROR_CODES.PASSWORD_UNCHANGED, HttpStatus.BAD_REQUEST));
  }
}

export class AdminProfileOperationFailedException extends InternalServerErrorException {
  constructor() {
    super(err(ADMIN_PROFILE_MESSAGES.ERR_OPERATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, ADMIN_PROFILE_ERROR_CODES.OPERATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
