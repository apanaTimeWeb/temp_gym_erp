// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for finance-staff-ledger-management (Rules 28, 36, 48).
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
  STAFF_LEDGER_ERROR_CODES,
  STAFF_LEDGER_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-staff-ledger-management/staff-ledger-management-constants/admin-finance-staff-ledger-management.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class StaffLedgerUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(err(STAFF_LEDGER_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, STAFF_LEDGER_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED));
  }
}
export class StaffLedgerInvalidIdException extends BadRequestException {
  constructor() {
    super(err(STAFF_LEDGER_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, STAFF_LEDGER_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST));
  }
}
export class StaffLedgerStaffNotFoundException extends NotFoundException {
  constructor() {
    super(err(STAFF_LEDGER_MESSAGES.ERR_STAFF_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, STAFF_LEDGER_ERROR_CODES.STAFF_NOT_FOUND, HttpStatus.NOT_FOUND));
  }
}
export class StaffLedgerBranchNotFoundException extends NotFoundException {
  constructor() {
    super(err(STAFF_LEDGER_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, STAFF_LEDGER_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND));
  }
}
export class StaffLedgerQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(err(STAFF_LEDGER_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, STAFF_LEDGER_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
