// RESPONSIBILITY: Typed HTTP exceptions including honest CONTRACT_CONFLICT and PDF export unavailability (Rules 5, 6, 11, 107).
// FLOW: Controllers/Services -> throw ManagerFinance*Exception -> ValidationExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { MANAGER_FINANCE_ERROR_CODES } from '@/backend-manager/manager-modules/manager-finance-expenses/finance-payments-and-summary/finance-payments-and-summary-constants/manager-finance-payments-and-summary.constants';

/** Thrown when request lacks authenticated actor context. */
export class ManagerFinanceUnauthenticatedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Authentication is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: MANAGER_FINANCE_ERROR_CODES.UNAUTHENTICATED,
        i18nKey: 'errors.unauthenticated',
        statusCode: HttpStatus.UNAUTHORIZED,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when custom range omits dates or startDate > endDate. */
export class ManagerFinanceInvalidDateRangeException extends HttpException {
  constructor() {
    super(
      {
        message: 'Provide valid startDate and endDate where startDate is not after endDate.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_FINANCE_ERROR_CODES.INVALID_DATE_RANGE,
        i18nKey: 'errors.invalidDateRange',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown honestly when PDF export is requested without an installed PDF rendering library. */
export class ManagerFinancePdfExportUnavailableException extends HttpException {
  constructor() {
    super(
      {
        message: 'PDF export is not configured on this server yet. Use CSV export instead.',
        error: ERROR_CATEGORIES.SERVICE_UNAVAILABLE,
        errorCode: MANAGER_FINANCE_ERROR_CODES.PDF_EXPORT_UNAVAILABLE,
        i18nKey: 'errors.pdfExportUnavailable',
        statusCode: HttpStatus.NOT_IMPLEMENTED,
      },
      HttpStatus.NOT_IMPLEMENTED,
    );
  }
}

/**
 * Fail-closed conflict preserving POST /api/v1/manager/finance/payments without bypassing ledger ownership.
 * Source FE features.md and forbidden.md disagree on whether payment collection belongs in this analytics leaf.
 */
export class ManagerFinancePaymentCollectionConflictException extends HttpException {
  constructor() {
    super(
      {
        message:
          'Payment collection is blocked here pending CONTRACT_CONFLICT resolution between analytics read-only scope and legacy payment form.',
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: MANAGER_FINANCE_ERROR_CODES.COLLECTION_CONTRACT_CONFLICT,
        i18nKey: 'errors.collectionContractConflict',
        statusCode: HttpStatus.CONFLICT,
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Thrown on unexpected DB failure (never converts DB errors to zero/empty). */
export class ManagerFinanceQueryFailedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Unable to load finance data right now.',
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: MANAGER_FINANCE_ERROR_CODES.QUERY_FAILED,
        i18nKey: 'errors.queryFailed',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
