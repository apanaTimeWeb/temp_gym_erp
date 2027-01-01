// RESPONSIBILITY: Declares typed custom exceptions for analytics-reports-cancellations (Rules 6, 9, 64, 107).
// FLOW: Controller/Service -> typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import { BadRequestException, HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_CANCELLATIONS_ERROR_CODES,
  SUPERADMIN_CANCELLATIONS_I18N_KEYS,
} from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-reports-cancellations/reports-cancellations-constants/superadmin-analytics-reports-cancellations.constants';

/** Thrown when request lacks a verified authenticated Superadmin actor. */
export class SuperadminCancellationsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_CANCELLATIONS_ERROR_CODES.UNAUTHENTICATED,
      messageKey: SUPERADMIN_CANCELLATIONS_I18N_KEYS.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Thrown when custom date range is missing, impossible (e.g., Feb 31), or inverted. */
export class SuperadminCancellationsInvalidDateRangeException extends BadRequestException {
  constructor() {
    super({
      message: 'Invalid or inverted cancellation report date range.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_CANCELLATIONS_ERROR_CODES.INVALID_DATE_RANGE,
      messageKey: SUPERADMIN_CANCELLATIONS_I18N_KEYS.INVALID_DATE_RANGE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
