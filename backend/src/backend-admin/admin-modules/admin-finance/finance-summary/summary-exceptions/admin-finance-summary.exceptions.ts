// RESPONSIBILITY: Typed HTTP exceptions with stable FIN_SUMMARY.* error codes using HttpStatus enums (Gate 7).
// FLOW: Service/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  FIN_SUMMARY_ERROR_CODES,
  FIN_SUMMARY_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-summary/summary-constants/admin-finance-summary.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class FinanceSummaryUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(err(FIN_SUMMARY_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, FIN_SUMMARY_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED));
  }
}

export class FinanceSummaryInvalidRangeException extends BadRequestException {
  constructor() {
    super(err(FIN_SUMMARY_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, FIN_SUMMARY_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST));
  }
}

export class FinanceSummaryBranchNotFoundException extends NotFoundException {
  constructor() {
    super(err(FIN_SUMMARY_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, FIN_SUMMARY_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND));
  }
}

export class FinanceSummaryQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(err(FIN_SUMMARY_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, FIN_SUMMARY_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
