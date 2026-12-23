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

import { SUPERADMIN_NOTIFICATIONS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-constants/superadmin-notifications.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminNotificationUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.notifications.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_NOTIFICATIONS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when a notification ID is missing, soft-deleted, or owned by another user (zero cross-user leak). */
export class SuperadminNotificationNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Notification not found.',
      messageKey: 'errors.notifications.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_NOTIFICATIONS_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised for invalid filter inputs or malformed notification parameters. */
export class SuperadminNotificationInvalidPayloadException extends BadRequestException {
  constructor(message: string, messageKey = 'errors.notifications.invalidPayload') {
    super({
      message,
      messageKey,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_NOTIFICATIONS_ERROR_CODES.INVALID_PAYLOAD,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when notification persistence hits a conflict state. */
export class SuperadminNotificationConflictException extends ConflictException {
  constructor(message: string, messageKey = 'errors.notifications.conflict') {
    super({
      message,
      messageKey,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_NOTIFICATIONS_ERROR_CODES.CONFLICT,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}
