// RESPONSIBILITY: Typed HTTP exceptions with stable REV_REPORT.* error codes using HttpStatus enums (Gate 7).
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
  REV_REPORT_ERROR_CODES,
  REV_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-revenue-report/revenue-report-constants/admin-finance-revenue-report.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class RevenueReportUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(REV_REPORT_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, REV_REPORT_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class RevenueReportInvalidRangeException extends BadRequestException {
  constructor() { super(err(REV_REPORT_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, REV_REPORT_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST)); }
}
export class RevenueReportBranchNotFoundException extends NotFoundException {
  constructor() { super(err(REV_REPORT_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, REV_REPORT_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class RevenueReportQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(REV_REPORT_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, REV_REPORT_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
