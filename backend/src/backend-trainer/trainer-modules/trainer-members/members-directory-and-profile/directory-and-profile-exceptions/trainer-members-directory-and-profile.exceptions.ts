// RESPONSIBILITY: Defines typed HttpException subclasses carrying structured errorCode and i18n messageKey (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services/Repositories -> typed exception -> global HttpExceptionFilter -> canonical ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_MEMBERS_ERROR_CODES,
  TRAINER_MEMBERS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-members/members-directory-and-profile/directory-and-profile-constants/trainer-members-directory-and-profile.constants';

const TRAINER_MEMBERS_MESSAGE_KEY_MAP = {
  UNAUTHENTICATED: 'trainer-members-directory-and-profile-errors.unauthenticated',
  TRAINER_NOT_FOUND: 'trainer-members-directory-and-profile-errors.trainerNotFound',
  MEMBER_NOT_FOUND: 'trainer-members-directory-and-profile-errors.memberNotFound',
  PLAN_NOT_FOUND: 'trainer-members-directory-and-profile-errors.planNotFound',
  INVALID_NOTE: 'trainer-members-directory-and-profile-errors.invalidNote',
  INVALID_BROADCAST: 'trainer-members-directory-and-profile-errors.invalidBroadcast',
} as const;

/** Base exception enforcing canonical ApiFailure metadata for trainer members directory & profile. */
export abstract class TrainerMembersBaseException extends HttpException {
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

/** Thrown when authenticated actor context is missing (HTTP 401). */
export class TrainerMembersUnauthenticatedException extends TrainerMembersBaseException {
  constructor() {
    super(
      TRAINER_MEMBERS_MESSAGES.UNAUTHENTICATED,
      TRAINER_MEMBERS_ERROR_CODES.UNAUTHENTICATED,
      TRAINER_MEMBERS_MESSAGE_KEY_MAP.UNAUTHENTICATED,
      HttpStatus.UNAUTHORIZED,
      ERROR_CATEGORIES.UNAUTHORIZED,
    );
  }
}

/** Thrown when caller has no active staff record in verified gym workspace (HTTP 404). */
export class TrainerMembersTrainerNotFoundException extends TrainerMembersBaseException {
  constructor() {
    super(
      TRAINER_MEMBERS_MESSAGES.TRAINER_PROFILE_NOT_FOUND,
      TRAINER_MEMBERS_ERROR_CODES.TRAINER_PROFILE_NOT_FOUND,
      TRAINER_MEMBERS_MESSAGE_KEY_MAP.TRAINER_NOT_FOUND,
      HttpStatus.NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
    );
  }
}

/** Thrown when target member is absent or not assigned to this trainer (HTTP 404). */
export class TrainerMembersMemberNotFoundException extends TrainerMembersBaseException {
  constructor() {
    super(
      TRAINER_MEMBERS_MESSAGES.MEMBER_NOT_FOUND,
      TRAINER_MEMBERS_ERROR_CODES.MEMBER_NOT_FOUND,
      TRAINER_MEMBERS_MESSAGE_KEY_MAP.MEMBER_NOT_FOUND,
      HttpStatus.NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
    );
  }
}

/** Thrown when referenced diet or workout plan does not exist in caller's gym (HTTP 404). */
export class TrainerMembersPlanNotFoundException extends TrainerMembersBaseException {
  constructor() {
    super(
      TRAINER_MEMBERS_MESSAGES.PLAN_NOT_FOUND,
      TRAINER_MEMBERS_ERROR_CODES.PLAN_NOT_FOUND,
      TRAINER_MEMBERS_MESSAGE_KEY_MAP.PLAN_NOT_FOUND,
      HttpStatus.NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
    );
  }
}

/** Thrown when sanitized note text is blank (HTTP 400). */
export class TrainerMembersInvalidNoteException extends TrainerMembersBaseException {
  constructor() {
    super(
      TRAINER_MEMBERS_MESSAGES.INVALID_NOTE,
      TRAINER_MEMBERS_ERROR_CODES.INVALID_NOTE,
      TRAINER_MEMBERS_MESSAGE_KEY_MAP.INVALID_NOTE,
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
    );
  }
}

/** Thrown when sanitized broadcast message is blank (HTTP 400). */
export class TrainerMembersInvalidBroadcastException extends TrainerMembersBaseException {
  constructor() {
    super(
      TRAINER_MEMBERS_MESSAGES.INVALID_BROADCAST,
      TRAINER_MEMBERS_ERROR_CODES.INVALID_BROADCAST,
      TRAINER_MEMBERS_MESSAGE_KEY_MAP.INVALID_BROADCAST,
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
    );
  }
}
