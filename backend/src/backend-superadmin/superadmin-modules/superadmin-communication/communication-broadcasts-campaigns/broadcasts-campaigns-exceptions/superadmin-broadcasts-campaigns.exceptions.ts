// RESPONSIBILITY: Owns domain-specific NestJS HTTP exceptions for communication-broadcasts-campaigns (Rules 9, 64).
// FLOW: Domain/Repository/Service/Controller -> typed HttpException -> ValidationExceptionFilter -> ApiFailure.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_BROADCASTS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-broadcasts-campaigns/broadcasts-campaigns-constants/superadmin-broadcasts-campaigns.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminBroadcastUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_BROADCASTS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested broadcast UUID or referenced target gym is missing. */
export class SuperadminBroadcastNotFoundException extends NotFoundException {
  constructor(
    message = 'Broadcast not found.',
    errorCode: string = SUPERADMIN_BROADCASTS_ERROR_CODES.NOT_FOUND,
  ) {
    super({
      message,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised for invalid schedule timestamps, untargeted recipients, or malformed payload fields. */
export class SuperadminBroadcastInvalidPayloadException extends BadRequestException {
  constructor(
    message: string,
    errorCode: string = SUPERADMIN_BROADCASTS_ERROR_CODES.INVALID_PAYLOAD,
  ) {
    super({
      message,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised on conflict constraints (e.g., concurrent duplicate state change). */
export class SuperadminBroadcastConflictException extends ConflictException {
  constructor(message: string) {
    super({
      message,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_BROADCASTS_ERROR_CODES.CONFLICT,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}
