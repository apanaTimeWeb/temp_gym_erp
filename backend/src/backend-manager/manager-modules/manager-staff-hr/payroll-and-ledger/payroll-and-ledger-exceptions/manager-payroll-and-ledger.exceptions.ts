// RESPONSIBILITY: Typed HTTP exceptions for manager payroll-and-ledger (Rules 5, 6, 11, 107).
// FLOW: Controllers/Services -> throw PayrollLedger*Exception -> ApiFailure envelope.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { PAYROLL_LEDGER_ERROR_CODES } from '@/backend-manager/manager-modules/manager-staff-hr/payroll-and-ledger/payroll-and-ledger-constants/manager-payroll-and-ledger.constants';

function makeException(status: HttpStatus, error: string, errorCode: string, message: string, i18nKey: string): HttpException {
  return new HttpException({ message, error, errorCode, i18nKey, statusCode: status }, status);
}

export class PayrollUnauthenticatedException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.UNAUTHORIZED, ERROR_CATEGORIES.UNAUTHORIZED, PAYROLL_LEDGER_ERROR_CODES.UNAUTHENTICATED, 'Authentication is required.', 'errors.unauthenticated').getResponse(), HttpStatus.UNAUTHORIZED);
  }
}

export class PayrollInvalidIdException extends HttpException {
  constructor(message = 'Invalid identifier.') {
    super(makeException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_LEDGER_ERROR_CODES.INVALID_ID, message, 'errors.invalidId').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class PayrollInvalidMonthException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_LEDGER_ERROR_CODES.INVALID_MONTH, 'Month must be a valid YYYY-MM value.', 'errors.invalidMonth').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class PayrollInvalidStatusException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_LEDGER_ERROR_CODES.INVALID_STATUS, 'Status must be PENDING, PARTIAL, or PAID.', 'errors.invalidStatus').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class PayrollInvalidPaymentModeException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_LEDGER_ERROR_CODES.INVALID_PAYMENT_MODE, 'Unsupported payment mode.', 'errors.invalidPaymentMode').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class PayrollInvalidAmountException extends HttpException {
  constructor(message = 'Amounts must be valid non-negative minor-unit integers with paid <= total.') {
    super(makeException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_LEDGER_ERROR_CODES.INVALID_AMOUNT, message, 'errors.invalidAmount').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class PayrollAmountExceedsDueException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.BAD_REQUEST, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_LEDGER_ERROR_CODES.AMOUNT_EXCEEDS_DUE, 'Due payment exceeds outstanding payroll balance.', 'errors.amountExceedsDue').getResponse(), HttpStatus.BAD_REQUEST);
  }
}

export class PayrollStaffNotFoundException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYROLL_LEDGER_ERROR_CODES.STAFF_NOT_FOUND, 'Staff member was not found in this branch.', 'errors.staffNotFound').getResponse(), HttpStatus.NOT_FOUND);
  }
}

export class PayrollRecordNotFoundException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYROLL_LEDGER_ERROR_CODES.PAYROLL_NOT_FOUND, 'Payroll record was not found in this branch.', 'errors.payrollNotFound').getResponse(), HttpStatus.NOT_FOUND);
  }
}

export class PayrollDuplicateException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.CONFLICT, ERROR_CATEGORIES.CONFLICT, PAYROLL_LEDGER_ERROR_CODES.DUPLICATE_PAYROLL, 'A payroll record already exists for this staff member and month.', 'errors.duplicatePayroll').getResponse(), HttpStatus.CONFLICT);
  }
}

export class PayrollOperationFailedException extends HttpException {
  constructor() {
    super(makeException(HttpStatus.INTERNAL_SERVER_ERROR, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, PAYROLL_LEDGER_ERROR_CODES.OPERATION_FAILED, 'Unable to process payroll operation right now.', 'errors.operationFailed').getResponse(), HttpStatus.INTERNAL_SERVER_ERROR);
  }
}
