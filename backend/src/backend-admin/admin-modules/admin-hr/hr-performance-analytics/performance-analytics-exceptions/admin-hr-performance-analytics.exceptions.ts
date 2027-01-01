// RESPONSIBILITY: Typed HTTP exceptions with stable HR_PERF.* error codes using HttpStatus enums (Gate 7).
// FLOW: Service/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  HR_PERF_ERROR_CODES,
  HR_PERF_MESSAGES,
} from '@/backend-admin/admin-modules/admin-hr/hr-performance-analytics/performance-analytics-constants/admin-hr-performance-analytics.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class HrPerfUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(err(HR_PERF_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, HR_PERF_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED));
  }
}

export class HrPerfBranchNotFoundException extends NotFoundException {
  constructor() {
    super(err(HR_PERF_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, HR_PERF_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND));
  }
}

export class HrPerfQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(err(HR_PERF_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, HR_PERF_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
