// RESPONSIBILITY: Typed HTTP exceptions with stable PAYROLL_REPORT.* error codes using HttpStatus enums (Gate 7).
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
  PAYROLL_REPORT_ERROR_CODES,
  PAYROLL_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-payroll-report/payroll-report-constants/admin-finance-payroll-report.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class PayrollReportUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(PAYROLL_REPORT_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, PAYROLL_REPORT_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class PayrollReportInvalidRangeException extends BadRequestException {
  constructor() { super(err(PAYROLL_REPORT_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, PAYROLL_REPORT_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST)); }
}
export class PayrollReportBranchNotFoundException extends NotFoundException {
  constructor() { super(err(PAYROLL_REPORT_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, PAYROLL_REPORT_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class PayrollReportQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(PAYROLL_REPORT_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, PAYROLL_REPORT_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
