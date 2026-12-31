// RESPONSIBILITY: Typed HTTP exceptions for manager expense-register-and-reporting (Rules 5, 6, 11, 107).
// FLOW: Controllers/Services/Repos -> throw ManagerExpense*Exception -> ValidationExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { MANAGER_EXPENSE_ERROR_CODES } from '@/backend-manager/manager-modules/manager-finance-expenses/expense-register-and-reporting/expense-register-and-reporting-constants/manager-expense-register-and-reporting.constants';

/** Thrown when request lacks verified authenticated actor. */
export class ManagerExpenseUnauthenticatedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Authentication is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.UNAUTHENTICATED,
        i18nKey: 'errors.unauthenticated',
        statusCode: HttpStatus.UNAUTHORIZED,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when expense UUID does not exist in caller gym+branch scope. */
export class ManagerExpenseNotFoundException extends HttpException {
  constructor() {
    super(
      {
        message: 'Expense record was not found.',
        error: ERROR_CATEGORIES.NOT_FOUND,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.NOT_FOUND,
        i18nKey: 'errors.notFound',
        statusCode: HttpStatus.NOT_FOUND,
      },
      HttpStatus.NOT_FOUND,
    );
  }
}

/** Thrown when bill_number duplicates an active expense in the same gym (PG 23505). */
export class ManagerExpenseDuplicateReferenceException extends HttpException {
  constructor() {
    super(
      {
        message: 'An expense with this reference/bill number already exists.',
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.DUPLICATE_REFERENCE,
        i18nKey: 'errors.duplicateReference',
        statusCode: HttpStatus.CONFLICT,
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Thrown when custom range omits dates, contains an invalid civil date, or startDate > endDate. */
export class ManagerExpenseInvalidDateRangeException extends HttpException {
  constructor(message = 'Provide valid startDate and endDate where startDate is not after endDate.') {
    super(
      {
        message,
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.INVALID_DATE_RANGE,
        i18nKey: 'errors.invalidDateRange',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when paymentMode is unsupported by DB CHK_expenses_pay_mode (e.g. 'Other'). */
export class ManagerExpenseInvalidPaymentModeException extends HttpException {
  constructor() {
    super(
      {
        message: 'Payment mode is not supported.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.INVALID_PAYMENT_MODE,
        i18nKey: 'errors.invalidPaymentMode',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when receiptUrl uses an unsafe scheme or is malformed. */
export class ManagerExpenseInvalidReceiptUrlException extends HttpException {
  constructor() {
    super(
      {
        message: 'Receipt URL must use http:// or https://.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.INVALID_RECEIPT_URL,
        i18nKey: 'errors.invalidReceiptUrl',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when PATCH provides no mutable fields. */
export class ManagerExpenseEmptyUpdateException extends HttpException {
  constructor() {
    super(
      {
        message: 'Provide at least one field to update.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.EMPTY_UPDATE,
        i18nKey: 'errors.emptyUpdate',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when DB rejects a CHECK constraint (PG 23514) or domain invariant (e.g. tax > amount). */
export class ManagerExpenseConstraintException extends HttpException {
  constructor(message = 'Expense payload violated a database constraint.') {
    super(
      {
        message,
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.CONSTRAINT_VIOLATION,
        i18nKey: 'errors.constraintViolation',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown when an unexpected DB failure occurs (never fakes empty/zero). */
export class ManagerExpenseQueryFailedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Unable to load expense data right now.',
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: MANAGER_EXPENSE_ERROR_CODES.QUERY_FAILED,
        i18nKey: 'errors.queryFailed',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
