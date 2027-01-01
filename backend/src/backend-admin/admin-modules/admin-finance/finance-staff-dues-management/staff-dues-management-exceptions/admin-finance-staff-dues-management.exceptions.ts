// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for finance-staff-dues-management (Rules 28, 36, 48).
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
  STAFF_DUES_ERROR_CODES,
  STAFF_DUES_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-dues-management/staff-dues-management-constants/admin-finance-staff-dues-management.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class StaffDuesUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(STAFF_DUES_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, STAFF_DUES_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class StaffDuesInvalidIdException extends BadRequestException {
  constructor() { super(err(STAFF_DUES_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DUES_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class StaffDuesInvalidAmountException extends BadRequestException {
  constructor() { super(err(STAFF_DUES_MESSAGES.ERR_INVALID_AMOUNT, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DUES_ERROR_CODES.INVALID_AMOUNT, HttpStatus.BAD_REQUEST)); }
}
export class StaffDuesExceedsBalanceException extends BadRequestException {
  constructor() { super(err(STAFF_DUES_MESSAGES.ERR_EXCEEDS_DUE, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DUES_ERROR_CODES.EXCEEDS_DUE, HttpStatus.BAD_REQUEST)); }
}
export class StaffDuesInvalidCurrencyException extends BadRequestException {
  constructor() { super(err(STAFF_DUES_MESSAGES.ERR_INVALID_CURRENCY, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DUES_ERROR_CODES.INVALID_CURRENCY, HttpStatus.BAD_REQUEST)); }
}
export class StaffDuesInvalidDateException extends BadRequestException {
  constructor() { super(err(STAFF_DUES_MESSAGES.ERR_INVALID_DATE, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_DUES_ERROR_CODES.INVALID_DATE, HttpStatus.BAD_REQUEST)); }
}
export class StaffDuesStaffNotFoundException extends NotFoundException {
  constructor() { super(err(STAFF_DUES_MESSAGES.ERR_STAFF_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, STAFF_DUES_ERROR_CODES.STAFF_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class StaffDuesMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(STAFF_DUES_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, STAFF_DUES_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
