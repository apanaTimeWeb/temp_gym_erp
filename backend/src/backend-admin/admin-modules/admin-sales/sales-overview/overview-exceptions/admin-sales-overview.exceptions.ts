// RESPONSIBILITY: Typed HTTP exceptions with stable SALES_OVERVIEW.* error codes (Rules 28, 36, 48).
// FLOW: QueryService/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SALES_OVERVIEW_ERROR_CODES,
  SALES_OVERVIEW_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-overview/overview-constants/admin-sales-overview.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class SalesOverviewUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(SALES_OVERVIEW_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, SALES_OVERVIEW_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class SalesOverviewInvalidIdException extends BadRequestException {
  constructor() { super(err(SALES_OVERVIEW_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, SALES_OVERVIEW_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class SalesOverviewInvalidRangeException extends BadRequestException {
  constructor() { super(err(SALES_OVERVIEW_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, SALES_OVERVIEW_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST)); }
}
export class SalesOverviewInvalidCurrencyException extends BadRequestException {
  constructor() { super(err(SALES_OVERVIEW_MESSAGES.ERR_INVALID_CURRENCY, ERROR_CATEGORIES.VALIDATION_ERROR, SALES_OVERVIEW_ERROR_CODES.INVALID_CURRENCY, HttpStatus.BAD_REQUEST)); }
}
export class SalesOverviewBranchNotFoundException extends NotFoundException {
  constructor() { super(err(SALES_OVERVIEW_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, SALES_OVERVIEW_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class SalesOverviewQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(SALES_OVERVIEW_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, SALES_OVERVIEW_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
