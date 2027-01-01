// RESPONSIBILITY: Typed HTTP exceptions with stable DASHBOARD.* error codes using HttpStatus enums (Gate 7, Rules 28, 36, 48).
// FLOW: Services/Controllers -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  DASHBOARD_ERROR_CODES,
  DASHBOARD_MESSAGES,
} from '@/backend-admin/admin-modules/admin-dashboard/dashboard-overview/overview-constants/admin-dashboard-overview.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class DashboardUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(DASHBOARD_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, DASHBOARD_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class DashboardInvalidRangeException extends BadRequestException {
  constructor() { super(err(DASHBOARD_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, DASHBOARD_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST)); }
}
export class DashboardBranchNotFoundException extends NotFoundException {
  constructor() { super(err(DASHBOARD_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, DASHBOARD_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class DashboardQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(DASHBOARD_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, DASHBOARD_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
