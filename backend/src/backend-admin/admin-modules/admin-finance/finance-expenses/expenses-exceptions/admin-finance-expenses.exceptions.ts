// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for finance-expenses (Rules 28, 36, 48).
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
  EXPENSES_ERROR_CODES,
  EXPENSES_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-expenses/expenses-constants/admin-finance-expenses.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class ExpensesUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(EXPENSES_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, EXPENSES_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class ExpensesInvalidIdException extends BadRequestException {
  constructor() { super(err(EXPENSES_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, EXPENSES_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class ExpensesBranchNotFoundException extends NotFoundException {
  constructor() { super(err(EXPENSES_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, EXPENSES_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class ExpensesQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(EXPENSES_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, EXPENSES_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
