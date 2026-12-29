// RESPONSIBILITY: Defines typed HttpException classes with DOMAIN.ENTITY.REASON codes and HttpStatus enums (Rules 5, 6, 9, 64, 107).
// FLOW: Controllers / Services -> typed exceptions -> global ExceptionFilter -> canonical ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_SESSION_ERROR_CODES,
  TRAINER_SESSION_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-sessions/sessions-constants/trainer-coaching-sessions.constants';

class TrainerSessionBaseException extends HttpException {
  constructor(status: HttpStatus, error: string, errorCode: string, message: string, messageKey: string) {
    super({ statusCode: status, error, errorCode, message, messageKey }, status);
  }
}

export class TrainerSessionUnauthenticatedException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED, TRAINER_SESSION_ERROR_CODES.UNAUTHENTICATED, TRAINER_SESSION_MESSAGES.UNAUTHENTICATED, 'TRAINER_SESSIONS.AUTH.REQUIRED');
  }
}

export class TrainerSessionStaffMissingException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN, TRAINER_SESSION_ERROR_CODES.STAFF_PROFILE_MISSING, TRAINER_SESSION_MESSAGES.STAFF_PROFILE_MISSING, 'TRAINER_SESSIONS.AUTH.STAFF_PROFILE_MISSING');
  }
}

export class TrainerSessionNotFoundException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, TRAINER_SESSION_ERROR_CODES.NOT_FOUND, TRAINER_SESSION_MESSAGES.NOT_FOUND, 'TRAINER_SESSIONS.ITEM.NOT_FOUND');
  }
}

export class TrainerBookingRequestNotFoundException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, TRAINER_SESSION_ERROR_CODES.BOOKING_REQUEST_NOT_FOUND, TRAINER_SESSION_MESSAGES.BOOKING_REQUEST_NOT_FOUND, 'TRAINER_SESSIONS.BOOKING_REQUEST.NOT_FOUND');
  }
}

export class TrainerSessionSlotConflictException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, TRAINER_SESSION_ERROR_CODES.SLOT_CONFLICT, TRAINER_SESSION_MESSAGES.SLOT_CONFLICT, 'TRAINER_SESSIONS.SLOT.CONFLICT');
  }
}

export class TrainerSessionInvalidStateException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, TRAINER_SESSION_ERROR_CODES.INVALID_STATE, TRAINER_SESSION_MESSAGES.INVALID_STATE, 'TRAINER_SESSIONS.STATE.INVALID_TRANSITION');
  }
}

export class TrainerSessionInvalidDatetimeException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, TRAINER_SESSION_ERROR_CODES.INVALID_DATETIME, TRAINER_SESSION_MESSAGES.INVALID_DATETIME, 'TRAINER_SESSIONS.FIELD.INVALID_DATETIME');
  }
}

export class TrainerSessionMemberRequiredException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, TRAINER_SESSION_ERROR_CODES.MEMBER_REQUIRED, TRAINER_SESSION_MESSAGES.MEMBER_REQUIRED, 'TRAINER_SESSIONS.FIELD.MEMBER_REQUIRED');
  }
}

export class TrainerSessionMemberNotAssignedException extends TrainerSessionBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, ERROR_CATEGORIES.FORBIDDEN, TRAINER_SESSION_ERROR_CODES.MEMBER_NOT_ASSIGNED, TRAINER_SESSION_MESSAGES.MEMBER_NOT_ASSIGNED, 'TRAINER_SESSIONS.ASSIGN.MEMBER_NOT_ASSIGNED');
  }
}
