// RESPONSIBILITY: Typed HTTP exceptions for manager sales-overview (Rules 5, 6, 11, 107).
// FLOW: Controller/Service -> throw SalesOverview*Exception -> ValidationExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { MANAGER_SALES_OVERVIEW_ERROR_CODES } from '@/backend-manager/manager-modules/manager-sales-billing/sales-overview/sales-overview-constants/manager-sales-overview.constants';

/** Thrown when request lacks authenticated actor context. */
export class SalesOverviewUnauthenticatedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Authentication is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: MANAGER_SALES_OVERVIEW_ERROR_CODES.UNAUTHENTICATED,
        i18nKey: 'errors.unauthenticated',
        statusCode: HttpStatus.UNAUTHORIZED,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when custom range omits dates or startDate > endDate. */
export class SalesOverviewInvalidDateRangeException extends HttpException {
  constructor() {
    super(
      {
        message: 'Provide valid startDate and endDate where startDate is not after endDate.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_SALES_OVERVIEW_ERROR_CODES.INVALID_DATE_RANGE,
        i18nKey: 'errors.invalidDateRange',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Thrown on unexpected DB failure (never fakes zero sales totals or empty arrays). */
export class SalesOverviewQueryFailedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Unable to load sales overview data right now.',
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: MANAGER_SALES_OVERVIEW_ERROR_CODES.QUERY_FAILED,
        i18nKey: 'errors.queryFailed',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
