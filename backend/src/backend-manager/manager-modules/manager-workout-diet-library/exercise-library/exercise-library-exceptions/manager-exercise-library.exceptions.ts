// RESPONSIBILITY: Typed HTTP exceptions with canonical errorCode & i18n keys for exercise-library (Rules 5, 6, 107).
import { HttpException, HttpStatus } from '@nestjs/common';

import {
  EXERCISE_ERROR_CODES,
  EXERCISE_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-workout-diet-library/exercise-library/exercise-library-constants/manager-exercise-library.constants';

export class ManagerExerciseLibraryBaseException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, errorCode: string, i18nKey: string, fallbackMessage: string) {
    super({ message: fallbackMessage, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

export class ExerciseUnauthenticatedException extends ManagerExerciseLibraryBaseException {
  constructor() { super(HttpStatus.UNAUTHORIZED, EXERCISE_ERROR_CODES.UNAUTHENTICATED, EXERCISE_I18N_KEYS.UNAUTHENTICATED, 'Authentication required.'); }
}

export class ExerciseInvalidIdException extends ManagerExerciseLibraryBaseException {
  constructor() { super(HttpStatus.BAD_REQUEST, EXERCISE_ERROR_CODES.INVALID_ID, EXERCISE_I18N_KEYS.INVALID_ID, 'Invalid exercise identifier.'); }
}

export class ExerciseEmptyUpdateException extends ManagerExerciseLibraryBaseException {
  constructor() { super(HttpStatus.BAD_REQUEST, EXERCISE_ERROR_CODES.EMPTY_UPDATE, EXERCISE_I18N_KEYS.EMPTY_UPDATE, 'At least one field must be provided to update an exercise.'); }
}

export class ExerciseNotFoundException extends ManagerExerciseLibraryBaseException {
  constructor() { super(HttpStatus.NOT_FOUND, EXERCISE_ERROR_CODES.NOT_FOUND, EXERCISE_I18N_KEYS.NOT_FOUND, 'Exercise not found.'); }
}

export class ExerciseDuplicateNameException extends ManagerExerciseLibraryBaseException {
  constructor() { super(HttpStatus.CONFLICT, EXERCISE_ERROR_CODES.DUPLICATE_NAME, EXERCISE_I18N_KEYS.DUPLICATE_NAME, 'An exercise with this name already exists.'); }
}

export class ExerciseQueryFailedException extends ManagerExerciseLibraryBaseException {
  constructor() { super(HttpStatus.INTERNAL_SERVER_ERROR, EXERCISE_ERROR_CODES.QUERY_FAILED, EXERCISE_I18N_KEYS.QUERY_FAILED, 'Unable to load exercises at this time.'); }
}

export class ExerciseMutationFailedException extends ManagerExerciseLibraryBaseException {
  constructor() { super(HttpStatus.INTERNAL_SERVER_ERROR, EXERCISE_ERROR_CODES.MUTATION_FAILED, EXERCISE_I18N_KEYS.MUTATION_FAILED, 'Unable to update exercise at this time.'); }
}
