// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for finance-payments (Rules 28, 36, 48).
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
  PAYMENTS_ERROR_CODES,
  PAYMENTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-payments/payments-constants/admin-finance-payments.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class PaymentsUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(PAYMENTS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, PAYMENTS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class PaymentsInvalidIdException extends BadRequestException {
  constructor() { super(err(PAYMENTS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, PAYMENTS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class PaymentsMemberNotFoundException extends NotFoundException {
  constructor() { super(err(PAYMENTS_MESSAGES.ERR_MEMBER_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYMENTS_ERROR_CODES.MEMBER_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PaymentsBranchNotFoundException extends NotFoundException {
  constructor() { super(err(PAYMENTS_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYMENTS_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PaymentsQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(PAYMENTS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, PAYMENTS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
