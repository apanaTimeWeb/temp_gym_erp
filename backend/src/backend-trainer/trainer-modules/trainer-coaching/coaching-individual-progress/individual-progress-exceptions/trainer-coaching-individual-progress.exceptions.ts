// RESPONSIBILITY: Defines typed HttpException classes with DOMAIN.ENTITY.REASON codes and HttpStatus enums (Rules 5, 6, 9, 64, 107).
// FLOW: Controllers / Services -> typed exceptions -> global ExceptionFilter -> canonical ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  TRAINER_PROGRESS_ERROR_CODES,
  TRAINER_PROGRESS_MESSAGES,
} from '@/backend-trainer/trainer-modules/trainer-coaching/coaching-individual-progress/individual-progress-constants/trainer-coaching-individual-progress.constants';

class TrainerProgressBaseException extends HttpException {
  constructor(status: HttpStatus, errorCode: string, message: string, messageKey: string) {
    super({ statusCode: status, errorCode, message, messageKey }, status);
  }
}

export class TrainerProgressUnauthenticatedException extends TrainerProgressBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, TRAINER_PROGRESS_ERROR_CODES.UNAUTHENTICATED, TRAINER_PROGRESS_MESSAGES.UNAUTHENTICATED, 'TRAINER_PROGRESS.AUTH.REQUIRED');
  }
}

export class TrainerProgressStaffMissingException extends TrainerProgressBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, TRAINER_PROGRESS_ERROR_CODES.STAFF_PROFILE_MISSING, TRAINER_PROGRESS_MESSAGES.STAFF_PROFILE_MISSING, 'TRAINER_PROGRESS.AUTH.STAFF_PROFILE_MISSING');
  }
}

export class TrainerProgressMemberNotAssignedException extends TrainerProgressBaseException {
  constructor() {
    super(HttpStatus.FORBIDDEN, TRAINER_PROGRESS_ERROR_CODES.MEMBER_NOT_ASSIGNED, TRAINER_PROGRESS_MESSAGES.MEMBER_NOT_ASSIGNED, 'TRAINER_PROGRESS.MEMBER.NOT_ASSIGNED');
  }
}

export class TrainerProgressEntryNotFoundException extends TrainerProgressBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, TRAINER_PROGRESS_ERROR_CODES.ENTRY_NOT_FOUND, TRAINER_PROGRESS_MESSAGES.ENTRY_NOT_FOUND, 'TRAINER_PROGRESS.ENTRY.NOT_FOUND');
  }
}

export class TrainerProgressInvalidDateException extends TrainerProgressBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, TRAINER_PROGRESS_ERROR_CODES.INVALID_DATE, TRAINER_PROGRESS_MESSAGES.INVALID_DATE, 'TRAINER_PROGRESS.FIELD.INVALID_DATE');
  }
}
