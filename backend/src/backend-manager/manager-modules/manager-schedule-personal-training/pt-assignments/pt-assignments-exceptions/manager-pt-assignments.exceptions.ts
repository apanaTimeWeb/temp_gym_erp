// RESPONSIBILITY: Typed HTTP exceptions with canonical errorCode & i18n keys for pt-assignments (Rules 5, 6, 107).
// FLOW: Service/Orchestrator -> throws typed exception -> GlobalExceptionFilter formats ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  PT_ASSIGNMENT_ERROR_CODES,
  PT_ASSIGNMENT_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-schedule-personal-training/pt-assignments/pt-assignments-constants/manager-pt-assignments.constants';

/** Base exception carrying structured errorCode and i18n key without leaking SQL/stacks. */
export class ManagerPtBaseException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, errorCode: string, i18nKey: string, fallbackMessage: string) {
    super({ message: fallbackMessage, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

export class PtUnauthenticatedException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, PT_ASSIGNMENT_ERROR_CODES.UNAUTHENTICATED, PT_ASSIGNMENT_I18N_KEYS.UNAUTHENTICATED, 'Authentication required.');
  }
}

export class PtInvalidIdException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, PT_ASSIGNMENT_ERROR_CODES.INVALID_ID, PT_ASSIGNMENT_I18N_KEYS.INVALID_ID, 'Invalid PT identifier.');
  }
}

export class PtAssignmentNotFoundException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, PT_ASSIGNMENT_ERROR_CODES.NOT_FOUND, PT_ASSIGNMENT_I18N_KEYS.NOT_FOUND, 'PT assignment not found.');
  }
}

export class PtMemberNotFoundException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, PT_ASSIGNMENT_ERROR_CODES.MEMBER_NOT_FOUND, PT_ASSIGNMENT_I18N_KEYS.MEMBER_NOT_FOUND, 'Member not found in this branch.');
  }
}

export class PtMemberBlacklistedException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, PT_ASSIGNMENT_ERROR_CODES.MEMBER_BLACKLISTED, PT_ASSIGNMENT_I18N_KEYS.MEMBER_BLACKLISTED, 'Blacklisted members cannot be assigned PT packages.');
  }
}

export class PtTrainerNotFoundException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, PT_ASSIGNMENT_ERROR_CODES.TRAINER_NOT_FOUND, PT_ASSIGNMENT_I18N_KEYS.TRAINER_NOT_FOUND, 'Trainer not found in this branch.');
  }
}

export class PtTrainerInactiveException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, PT_ASSIGNMENT_ERROR_CODES.TRAINER_INACTIVE, PT_ASSIGNMENT_I18N_KEYS.TRAINER_INACTIVE, 'Only active trainers can receive new PT assignments.');
  }
}

export class PtPackageNotFoundException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, PT_ASSIGNMENT_ERROR_CODES.PACKAGE_NOT_FOUND, PT_ASSIGNMENT_I18N_KEYS.PACKAGE_NOT_FOUND, 'PT package not found in this branch.');
  }
}

export class PtAssignmentNotActiveException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, PT_ASSIGNMENT_ERROR_CODES.NOT_ACTIVE, PT_ASSIGNMENT_I18N_KEYS.NOT_ACTIVE, 'Only active PT assignments can complete sessions.');
  }
}

export class PtNoSessionsRemainingException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, PT_ASSIGNMENT_ERROR_CODES.NO_SESSIONS_REMAINING, PT_ASSIGNMENT_I18N_KEYS.NO_SESSIONS_REMAINING, 'No remaining sessions left on this PT assignment.');
  }
}

export class PtQueryFailedException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.INTERNAL_SERVER_ERROR, PT_ASSIGNMENT_ERROR_CODES.QUERY_FAILED, PT_ASSIGNMENT_I18N_KEYS.QUERY_FAILED, 'Unable to load PT data at this time.');
  }
}

export class PtMutationFailedException extends ManagerPtBaseException {
  constructor() {
    super(HttpStatus.INTERNAL_SERVER_ERROR, PT_ASSIGNMENT_ERROR_CODES.MUTATION_FAILED, PT_ASSIGNMENT_I18N_KEYS.MUTATION_FAILED, 'Unable to process PT action at this time.');
  }
}
