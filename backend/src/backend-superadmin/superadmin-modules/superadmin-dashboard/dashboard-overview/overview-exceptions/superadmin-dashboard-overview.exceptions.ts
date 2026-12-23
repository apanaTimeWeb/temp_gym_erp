// RESPONSIBILITY: Owns domain-specific NestJS HTTP exceptions with namespaced i18n messageKeys (Rules 6, 9, 64, 107).
// FLOW: WindowResolver/Controller -> typed HttpException -> ValidationExceptionFilter -> ApiFailure.

import { BadRequestException, HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_DASHBOARD_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-dashboard/dashboard-overview/overview-constants/superadmin-dashboard-overview.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminDashboardUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.dashboard_overview.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_DASHBOARD_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when custom date bounds are invalid calendar dates or startDate > endDate. */
export class SuperadminDashboardInvalidDateRangeException extends BadRequestException {
  constructor() {
    super({
      message: 'Invalid dashboard date range.',
      messageKey: 'errors.dashboard_overview.invalidDateRange',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_DASHBOARD_ERROR_CODES.INVALID_DATE_RANGE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
