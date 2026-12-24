// RESPONSIBILITY: Typed HTTP exceptions with stable SALES_MEM_REPORT.* error codes using HttpStatus enums (Gate 7).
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
  SALES_MEM_REPORT_ERROR_CODES,
  SALES_MEM_REPORT_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-report/membership-report-constants/admin-sales-membership-report.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class SalesMemReportUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(
      err(
        SALES_MEM_REPORT_MESSAGES.ERR_UNAUTHENTICATED,
        ERROR_CATEGORIES.UNAUTHORIZED,
        SALES_MEM_REPORT_ERROR_CODES.UNAUTHENTICATED,
        HttpStatus.UNAUTHORIZED,
      ),
    );
  }
}

export class SalesMemReportInvalidRangeException extends BadRequestException {
  constructor() {
    super(
      err(
        SALES_MEM_REPORT_MESSAGES.ERR_INVALID_RANGE,
        ERROR_CATEGORIES.VALIDATION_ERROR,
        SALES_MEM_REPORT_ERROR_CODES.INVALID_RANGE,
        HttpStatus.BAD_REQUEST,
      ),
    );
  }
}

export class SalesMemReportBranchNotFoundException extends NotFoundException {
  constructor() {
    super(
      err(
        SALES_MEM_REPORT_MESSAGES.ERR_BRANCH_NOT_FOUND,
        ERROR_CATEGORIES.NOT_FOUND,
        SALES_MEM_REPORT_ERROR_CODES.BRANCH_NOT_FOUND,
        HttpStatus.NOT_FOUND,
      ),
    );
  }
}

export class SalesMemReportQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(
      err(
        SALES_MEM_REPORT_MESSAGES.ERR_QUERY_FAILED,
        ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        SALES_MEM_REPORT_ERROR_CODES.QUERY_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      ),
    );
  }
}
