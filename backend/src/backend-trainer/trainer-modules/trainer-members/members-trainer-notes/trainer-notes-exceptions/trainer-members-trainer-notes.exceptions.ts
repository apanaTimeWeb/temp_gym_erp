// RESPONSIBILITY: Typed HttpException subclasses carrying structured errorCode and i18n messageKey (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services/Repositories -> typed exception -> global HttpExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_NOTES_ERROR_CODES,
  TRAINER_NOTES_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-members/members-trainer-notes/trainer-notes-constants/trainer-members-trainer-notes.constants';

const MESSAGE_KEYS = {
  UNAUTHENTICATED: 'trainer-members-trainer-notes-errors.unauthenticated',
  TRAINER_NOT_FOUND: 'trainer-members-trainer-notes-errors.trainerNotFound',
  MEMBER_NOT_FOUND: 'trainer-members-trainer-notes-errors.memberNotFound',
  NOTE_NOT_FOUND: 'trainer-members-trainer-notes-errors.noteNotFound',
  INVALID_NOTE: 'trainer-members-trainer-notes-errors.invalidNote',
} as const;

/** Base exception enforcing canonical ApiFailure metadata for trainer notes. */
export abstract class TrainerNotesBaseException extends HttpException {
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

export class TrainerNotesUnauthenticatedException extends TrainerNotesBaseException {
  constructor() {
    super(
      TRAINER_NOTES_MESSAGES.UNAUTHENTICATED,
      TRAINER_NOTES_ERROR_CODES.UNAUTHENTICATED,
      MESSAGE_KEYS.UNAUTHENTICATED,
      HttpStatus.UNAUTHORIZED,
      ERROR_CATEGORIES.UNAUTHORIZED,
    );
  }
}

export class TrainerNotesTrainerNotFoundException extends TrainerNotesBaseException {
  constructor() {
    super(
      TRAINER_NOTES_MESSAGES.TRAINER_NOT_FOUND,
      TRAINER_NOTES_ERROR_CODES.TRAINER_NOT_FOUND,
      MESSAGE_KEYS.TRAINER_NOT_FOUND,
      HttpStatus.NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
    );
  }
}

export class TrainerNotesMemberNotFoundException extends TrainerNotesBaseException {
  constructor() {
    super(
      TRAINER_NOTES_MESSAGES.MEMBER_NOT_FOUND,
      TRAINER_NOTES_ERROR_CODES.MEMBER_NOT_FOUND,
      MESSAGE_KEYS.MEMBER_NOT_FOUND,
      HttpStatus.NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
    );
  }
}

export class TrainerNotesNoteNotFoundException extends TrainerNotesBaseException {
  constructor() {
    super(
      TRAINER_NOTES_MESSAGES.NOTE_NOT_FOUND,
      TRAINER_NOTES_ERROR_CODES.NOTE_NOT_FOUND,
      MESSAGE_KEYS.NOTE_NOT_FOUND,
      HttpStatus.NOT_FOUND,
      ERROR_CATEGORIES.NOT_FOUND,
    );
  }
}

export class TrainerNotesInvalidException extends TrainerNotesBaseException {
  constructor() {
    super(
      TRAINER_NOTES_MESSAGES.INVALID_NOTE,
      TRAINER_NOTES_ERROR_CODES.INVALID_NOTE,
      MESSAGE_KEYS.INVALID_NOTE,
      HttpStatus.BAD_REQUEST,
      ERROR_CATEGORIES.VALIDATION_ERROR,
    );
  }
}
