// RESPONSIBILITY: Typed HTTP exceptions with stable PNL_REPORT.* error codes using HttpStatus enums (Gate 7).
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
  PNL_REPORT_ERROR_CODES,
  PNL_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-profit-and-loss-report/profit-and-loss-report-constants/admin-finance-profit-and-loss-report.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class PnLReportUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(PNL_REPORT_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, PNL_REPORT_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class PnLReportInvalidRangeException extends BadRequestException {
  constructor() { super(err(PNL_REPORT_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, PNL_REPORT_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST)); }
}
export class PnLReportBranchNotFoundException extends NotFoundException {
  constructor() { super(err(PNL_REPORT_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PNL_REPORT_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PnLReportQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(PNL_REPORT_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, PNL_REPORT_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
