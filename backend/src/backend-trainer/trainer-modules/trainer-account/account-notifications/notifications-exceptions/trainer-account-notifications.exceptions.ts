// RESPONSIBILITY: Defines typed HttpException subclasses carrying errorCode and i18n messageKey (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services/Repositories -> typed exception -> global HttpExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  TRAINER_NOTIFICATIONS_ERROR_CODES,
  TRAINER_NOTIFICATIONS_MESSAGE_KEYS,
  TRAINER_NOTIFICATIONS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';

/** Base exception enforcing canonical ApiFailure metadata for trainer account-notifications. */
export abstract class TrainerAccountNotificationsBaseException extends HttpException {
  public readonly errorCode: string;
  public readonly messageKey: string;

  protected constructor(
    message: string,
    errorCode: string,
    messageKey: string,
    statusCode: HttpStatus,
    error: string,
  ) {
    super({ message, error, errorCode, messageKey, statusCode }, statusCode);
    this.errorCode = errorCode;
    this.messageKey = messageKey;
  }
}

/** Thrown when authenticated actor context is missing on a protected endpoint (HTTP 401). */
export class TrainerAccountNotificationsUnauthenticatedException extends TrainerAccountNotificationsBaseException {
  constructor() {
    super(
      TRAINER_NOTIFICATIONS_MESSAGES.UNAUTHENTICATED,
      TRAINER_NOTIFICATIONS_ERROR_CODES.UNAUTHENTICATED,
      TRAINER_NOTIFICATIONS_MESSAGE_KEYS.UNAUTHENTICATED,
      HttpStatus.UNAUTHORIZED,
      'UNAUTHORIZED',
    );
  }
}

/** Thrown when notification row does not exist or belongs to another user/tenant (HTTP 404). */
export class TrainerAccountNotificationsNotFoundException extends TrainerAccountNotificationsBaseException {
  constructor() {
    super(
      TRAINER_NOTIFICATIONS_MESSAGES.NOT_FOUND,
      TRAINER_NOTIFICATIONS_ERROR_CODES.NOT_FOUND,
      TRAINER_NOTIFICATIONS_MESSAGE_KEYS.NOT_FOUND,
      HttpStatus.NOT_FOUND,
      'NOT_FOUND',
    );
  }
}
