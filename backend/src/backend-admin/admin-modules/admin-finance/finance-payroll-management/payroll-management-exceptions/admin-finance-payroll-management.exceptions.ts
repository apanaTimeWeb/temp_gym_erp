// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for finance-payroll-management (Rules 28, 36, 48).
// FLOW: Services/Controllers -> throw typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  PAYROLL_ERROR_CODES,
  PAYROLL_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-management/payroll-management-constants/admin-finance-payroll-management.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class PayrollUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, PAYROLL_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class PayrollInvalidIdException extends BadRequestException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class PayrollInvalidMonthException extends BadRequestException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_INVALID_MONTH, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_ERROR_CODES.INVALID_MONTH, HttpStatus.BAD_REQUEST)); }
}
export class PayrollInvalidCurrencyException extends BadRequestException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_INVALID_CURRENCY, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_ERROR_CODES.INVALID_CURRENCY, HttpStatus.BAD_REQUEST)); }
}
export class PayrollInvalidAmountException extends BadRequestException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_INVALID_AMOUNT, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_ERROR_CODES.INVALID_AMOUNT, HttpStatus.BAD_REQUEST)); }
}
export class PayrollEmptyUpdateException extends BadRequestException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_EMPTY_UPDATE, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_ERROR_CODES.EMPTY_UPDATE, HttpStatus.BAD_REQUEST)); }
}
export class PayrollStaffMismatchException extends BadRequestException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_STAFF_MISMATCH, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_ERROR_CODES.STAFF_MISMATCH, HttpStatus.BAD_REQUEST)); }
}
export class PayrollReversalRequiredException extends ConflictException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_REVERSAL_REQUIRED, ERROR_CATEGORIES.CONFLICT, PAYROLL_ERROR_CODES.REVERSAL_REQUIRED, HttpStatus.CONFLICT)); }
}
export class PayrollInvalidReversalException extends ConflictException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_INVALID_REVERSAL, ERROR_CATEGORIES.CONFLICT, PAYROLL_ERROR_CODES.INVALID_REVERSAL, HttpStatus.CONFLICT)); }
}
export class PayrollStaffNotFoundException extends NotFoundException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_STAFF_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYROLL_ERROR_CODES.STAFF_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PayrollBranchNotFoundException extends NotFoundException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYROLL_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PayrollRecordNotFoundException extends NotFoundException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_RECORD_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYROLL_ERROR_CODES.RECORD_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PayrollDuplicateRunException extends ConflictException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_DUPLICATE_RUN, ERROR_CATEGORIES.CONFLICT, PAYROLL_ERROR_CODES.DUPLICATE_RUN, HttpStatus.CONFLICT)); }
}
export class PayrollQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, PAYROLL_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
export class PayrollMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(PAYROLL_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, PAYROLL_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
