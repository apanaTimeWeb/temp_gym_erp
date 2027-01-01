// RESPONSIBILITY: Declares typed custom exceptions for affiliates-payout-history (Rules 6, 9, 64, 107).
// FLOW: Controller/Service -> typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import { BadRequestException, HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_PAYOUT_HISTORY_ERROR_CODES,
  SUPERADMIN_PAYOUT_HISTORY_I18N_KEYS,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-payout-history/payout-history-constants/superadmin-affiliates-payout-history.constants';

/** Thrown when request lacks a verified authenticated Superadmin actor. */
export class SuperadminPayoutHistoryUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_PAYOUT_HISTORY_ERROR_CODES.UNAUTHENTICATED,
      messageKey: SUPERADMIN_PAYOUT_HISTORY_I18N_KEYS.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Thrown when payout history query filters contain unsupported values. */
export class SuperadminPayoutHistoryInvalidQueryException extends BadRequestException {
  constructor() {
    super({
      message: 'Invalid payout history query parameters.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_PAYOUT_HISTORY_ERROR_CODES.INVALID_QUERY,
      messageKey: SUPERADMIN_PAYOUT_HISTORY_I18N_KEYS.INVALID_QUERY,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
