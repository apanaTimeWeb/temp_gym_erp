// RESPONSIBILITY: Typed HttpException subclasses carrying structured errorCode and i18n messageKey (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services/Repositories -> typed exception -> global HttpExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  TRAINER_EXERCISE_ERROR_CODES,
  TRAINER_EXERCISE_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-exercise-management/exercise-management-constants/trainer-coaching-exercise-management.constants';

const MESSAGE_KEYS = {
  UNAUTHENTICATED: 'trainer-coaching-exercise-management-errors.unauthenticated',
  NOT_FOUND: 'trainer-coaching-exercise-management-errors.notFound',
  DUPLICATE_NAME: 'trainer-coaching-exercise-management-errors.duplicateName',
  INVALID_DIFFICULTY: 'trainer-coaching-exercise-management-errors.invalidDifficulty',
  INVALID_CONTENT: 'trainer-coaching-exercise-management-errors.invalidContent',
  EMPTY_UPDATE: 'trainer-coaching-exercise-management-errors.emptyUpdate',
} as const;

/** Base exception enforcing canonical ApiFailure metadata. */
export abstract class TrainerExerciseBaseException extends HttpException {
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

export class TrainerExerciseUnauthenticatedException extends TrainerExerciseBaseException {
  constructor() {
    super(TRAINER_EXERCISE_MESSAGES.UNAUTHENTICATED, TRAINER_EXERCISE_ERROR_CODES.UNAUTHENTICATED, MESSAGE_KEYS.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED);
  }
}

export class TrainerExerciseNotFoundException extends TrainerExerciseBaseException {
  constructor() {
    super(TRAINER_EXERCISE_MESSAGES.NOT_FOUND, TRAINER_EXERCISE_ERROR_CODES.NOT_FOUND, MESSAGE_KEYS.NOT_FOUND, HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND);
  }
}

export class TrainerExerciseDuplicateNameException extends TrainerExerciseBaseException {
  constructor() {
    super(TRAINER_EXERCISE_MESSAGES.DUPLICATE_NAME, TRAINER_EXERCISE_ERROR_CODES.DUPLICATE_NAME, MESSAGE_KEYS.DUPLICATE_NAME, HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT);
  }
}

export class TrainerExerciseInvalidDifficultyException extends TrainerExerciseBaseException {
  constructor() {
    super(TRAINER_EXERCISE_MESSAGES.INVALID_DIFFICULTY, TRAINER_EXERCISE_ERROR_CODES.INVALID_DIFFICULTY, MESSAGE_KEYS.INVALID_DIFFICULTY, HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR);
  }
}

export class TrainerExerciseInvalidContentException extends TrainerExerciseBaseException {
  constructor() {
    super(TRAINER_EXERCISE_MESSAGES.INVALID_CONTENT, TRAINER_EXERCISE_ERROR_CODES.INVALID_CONTENT, MESSAGE_KEYS.INVALID_CONTENT, HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR);
  }
}

export class TrainerExerciseEmptyUpdateException extends TrainerExerciseBaseException {
  constructor() {
    super(TRAINER_EXERCISE_MESSAGES.EMPTY_UPDATE, TRAINER_EXERCISE_ERROR_CODES.EMPTY_UPDATE, MESSAGE_KEYS.EMPTY_UPDATE, HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR);
  }
}
