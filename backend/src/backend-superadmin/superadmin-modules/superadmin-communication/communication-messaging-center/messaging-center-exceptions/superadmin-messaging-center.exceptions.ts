// RESPONSIBILITY: Owns domain-specific NestJS HTTP exceptions with namespaced i18n messageKeys (Rules 6, 9, 64, 107).
// FLOW: Domain/Repository/Service/Controller -> typed HttpException -> ValidationExceptionFilter -> ApiFailure.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_MESSAGES_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-messaging-center/messaging-center-constants/superadmin-messaging-center.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminMessageUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.messaging_center.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_MESSAGES_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the target tenant gym UUID does not exist or is inactive/deleted. */
export class SuperadminMessageTenantNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Target tenant gym not found.',
      messageKey: 'errors.messaging_center.tenantNotFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_MESSAGES_ERROR_CODES.TENANT_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised for invalid date bounds or missing channel contact destination. */
export class SuperadminMessageInvalidPayloadException extends BadRequestException {
  constructor(message: string, messageKey = 'errors.messaging_center.invalidPayload') {
    super({
      message,
      messageKey,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_MESSAGES_ERROR_CODES.INVALID_PAYLOAD,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when message persistence encounters a conflict state. */
export class SuperadminMessageConflictException extends ConflictException {
  constructor(message: string, messageKey = 'errors.messaging_center.conflict') {
    super({
      message,
      messageKey,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_MESSAGES_ERROR_CODES.CONFLICT,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}
