// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for finance-payouts-management (Rules 28, 36, 48).
// FLOW: Services/Controllers -> throw typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  PAYOUTS_ERROR_CODES,
  PAYOUTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-payouts-management/payouts-management-constants/admin-finance-payouts-management.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class PayoutsUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(PAYOUTS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, PAYOUTS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class PayoutsInvalidIdException extends BadRequestException {
  constructor() { super(err(PAYOUTS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, PAYOUTS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class PayoutsInvalidMonthException extends BadRequestException {
  constructor() { super(err(PAYOUTS_MESSAGES.ERR_INVALID_MONTH, ERROR_CATEGORIES.VALIDATION_ERROR, PAYOUTS_ERROR_CODES.INVALID_MONTH, HttpStatus.BAD_REQUEST)); }
}
export class PayoutsBranchNotFoundException extends NotFoundException {
  constructor() { super(err(PAYOUTS_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYOUTS_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PayoutsRecordNotFoundException extends NotFoundException {
  constructor() { super(err(PAYOUTS_MESSAGES.ERR_RECORD_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYOUTS_ERROR_CODES.RECORD_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PayoutsQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(PAYOUTS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, PAYOUTS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
