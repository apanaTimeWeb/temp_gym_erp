// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for finance-salary-advance-management (Rules 28, 36, 48).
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
  SALARY_ADVANCE_ERROR_CODES,
  SALARY_ADVANCE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-salary-advance-management/salary-advance-management-constants/admin-finance-salary-advance-management.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class SalaryAdvanceUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(SALARY_ADVANCE_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, SALARY_ADVANCE_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class SalaryAdvanceInvalidIdException extends BadRequestException {
  constructor() { super(err(SALARY_ADVANCE_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, SALARY_ADVANCE_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class SalaryAdvanceInvalidAmountException extends BadRequestException {
  constructor() { super(err(SALARY_ADVANCE_MESSAGES.ERR_INVALID_AMOUNT, ERROR_CATEGORIES.VALIDATION_ERROR, SALARY_ADVANCE_ERROR_CODES.INVALID_AMOUNT, HttpStatus.BAD_REQUEST)); }
}
export class SalaryAdvanceInvalidCurrencyException extends BadRequestException {
  constructor() { super(err(SALARY_ADVANCE_MESSAGES.ERR_INVALID_CURRENCY, ERROR_CATEGORIES.VALIDATION_ERROR, SALARY_ADVANCE_ERROR_CODES.INVALID_CURRENCY, HttpStatus.BAD_REQUEST)); }
}
export class SalaryAdvanceInvalidDateException extends BadRequestException {
  constructor() { super(err(SALARY_ADVANCE_MESSAGES.ERR_INVALID_DATE, ERROR_CATEGORIES.VALIDATION_ERROR, SALARY_ADVANCE_ERROR_CODES.INVALID_DATE, HttpStatus.BAD_REQUEST)); }
}
export class SalaryAdvanceStaffNotFoundException extends NotFoundException {
  constructor() { super(err(SALARY_ADVANCE_MESSAGES.ERR_STAFF_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, SALARY_ADVANCE_ERROR_CODES.STAFF_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class SalaryAdvanceMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(SALARY_ADVANCE_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, SALARY_ADVANCE_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
