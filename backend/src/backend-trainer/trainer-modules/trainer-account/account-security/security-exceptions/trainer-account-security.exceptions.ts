// RESPONSIBILITY: Defines typed HttpException subclasses carrying structured errorCode and i18n messageKey (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services/Repositories -> typed exception -> global HttpExceptionFilter -> canonical ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_SECURITY_ERROR_CODES,
  TRAINER_SECURITY_MESSAGE_KEYS,
  TRAINER_SECURITY_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-security/security-constants/trainer-account-security.constants';

/** Base exception enforcing canonical ApiFailure payload metadata for trainer account-security. */
export abstract class TrainerAccountSecurityBaseException extends HttpException {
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
export class TrainerAccountSecurityUnauthenticatedException extends TrainerAccountSecurityBaseException {
  constructor() {
    super(
      TRAINER_SECURITY_MESSAGES.UNAUTHENTICATED,
      TRAINER_SECURITY_ERROR_CODES.UNAUTHENTICATED,
      TRAINER_SECURITY_MESSAGE_KEYS.UNAUTHENTICATED,
      HttpStatus.UNAUTHORIZED,
      ERROR_CATEGORIES.UNAUTHORIZED,
    );
  }
}

/** Thrown when active TRAINER account membership is missing in verified JWT workspace (HTTP 404). */
export class TrainerAccountSecurityNotFoundException extends TrainerAccountSecurityBaseException {
  constructor() {
    super(
      TRAINER_SECURITY_MESSAGES.ACCOUNT_NOT_FOUND,
      TRAINER_SECURITY_ERROR_CODES.ACCOUNT_NOT_FOUND,
      TRAINER_SECURITY_MESSAGE_KEYS.ACCOUNT_NOT_FOUND,
      HttpStatus.NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
    );
  }
}

/** Thrown when supplied currentPassword fails constant-time scrypt verification (HTTP 401). */
export class TrainerAccountSecurityInvalidPasswordException extends TrainerAccountSecurityBaseException {
  constructor() {
    super(
      TRAINER_SECURITY_MESSAGES.CURRENT_PASSWORD_INVALID,
      TRAINER_SECURITY_ERROR_CODES.CURRENT_PASSWORD_INVALID,
      TRAINER_SECURITY_MESSAGE_KEYS.CURRENT_PASSWORD_INVALID,
      HttpStatus.UNAUTHORIZED,
      ERROR_CATEGORIES.UNAUTHORIZED,
    );
  }
}

/** Thrown when optional confirmPassword does not match newPassword (HTTP 400). */
export class TrainerAccountSecurityPasswordMismatchException extends TrainerAccountSecurityBaseException {
  constructor() {
    super(
      TRAINER_SECURITY_MESSAGES.PASSWORD_MISMATCH,
      TRAINER_SECURITY_ERROR_CODES.PASSWORD_MISMATCH,
      TRAINER_SECURITY_MESSAGE_KEYS.PASSWORD_MISMATCH,
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
    );
  }
}

/** Thrown when newPassword matches currentPassword identically (HTTP 400). */
export class TrainerAccountSecurityPasswordUnchangedException extends TrainerAccountSecurityBaseException {
  constructor() {
    super(
      TRAINER_SECURITY_MESSAGES.PASSWORD_UNCHANGED,
      TRAINER_SECURITY_ERROR_CODES.PASSWORD_UNCHANGED,
      TRAINER_SECURITY_MESSAGE_KEYS.PASSWORD_UNCHANGED,
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
    );
  }
}
