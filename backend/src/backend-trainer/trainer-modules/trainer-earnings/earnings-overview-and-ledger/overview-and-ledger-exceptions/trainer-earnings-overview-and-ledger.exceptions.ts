// RESPONSIBILITY: Domain-typed HTTP exceptions for earnings-overview-and-ledger with stable errorCode & i18n keys (Rules 5, 6, 9, 107).
// FLOW: Controllers/Services/Domain -> typed HttpException -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { TRAINER_EARNINGS_ERROR_CODES } from '@/backend-trainer/trainer-modules/trainer-earnings/earnings-overview-and-ledger/overview-and-ledger-constants/trainer-earnings-overview-and-ledger.constants';

class TrainerEarningsBaseException extends HttpException {
  constructor(status: HttpStatus, errorCode: string, error: string, message: string, i18nKey: string) {
    super({ statusCode: status, errorCode, error, message, i18nKey }, status);
  }
}

export class TrainerEarningsUnauthenticatedException extends TrainerEarningsBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, TRAINER_EARNINGS_ERROR_CODES.UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, 'Authentication is required to view earnings.', 'trainer-earnings-overview-and-ledger-errors.UNAUTHENTICATED');
  }
}

export class TrainerEarningsStaffMissingException extends TrainerEarningsBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, TRAINER_EARNINGS_ERROR_CODES.STAFF_MISSING, ERROR_CATEGORIES.NOT_FOUND, 'Trainer staff profile was not found for this gym.', 'trainer-earnings-overview-and-ledger-errors.STAFF_MISSING');
  }
}

export class TrainerEarningsInvalidDateRangeException extends TrainerEarningsBaseException {
  constructor(message = 'End date must be greater than or equal to start date.') {
    super(HttpStatus.BAD_REQUEST, TRAINER_EARNINGS_ERROR_CODES.INVALID_DATE_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, message, 'trainer-earnings-overview-and-ledger-errors.INVALID_DATE_RANGE');
  }
}

export class TrainerEarningsInvalidAmountException extends TrainerEarningsBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, TRAINER_EARNINGS_ERROR_CODES.INVALID_AMOUNT, ERROR_CATEGORIES.VALIDATION_ERROR, 'Advance amount must be a positive integer within policy limits (minor units).', 'trainer-earnings-overview-and-ledger-errors.INVALID_AMOUNT');
  }
}

export class TrainerEarningsInvalidReasonException extends TrainerEarningsBaseException {
  constructor() {
    super(HttpStatus.BAD_REQUEST, TRAINER_EARNINGS_ERROR_CODES.INVALID_REASON, ERROR_CATEGORIES.VALIDATION_ERROR, 'Advance reason must contain visible text.', 'trainer-earnings-overview-and-ledger-errors.INVALID_REASON');
  }
}

export class TrainerEarningsPendingAdvanceExistsException extends TrainerEarningsBaseException {
  constructor() {
    super(HttpStatus.CONFLICT, TRAINER_EARNINGS_ERROR_CODES.PENDING_ADVANCE_EXISTS, ERROR_CATEGORIES.CONFLICT, 'You already have a pending advance request awaiting review.', 'trainer-earnings-overview-and-ledger-errors.PENDING_ADVANCE_EXISTS');
  }
}
