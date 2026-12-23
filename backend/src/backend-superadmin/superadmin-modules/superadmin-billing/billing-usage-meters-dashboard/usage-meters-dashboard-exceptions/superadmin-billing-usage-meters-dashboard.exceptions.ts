// RESPONSIBILITY: Owns domain-specific NestJS HTTP exceptions for billing-usage-meters-dashboard (Rules 9, 64).
// FLOW: Domain/Service/Controller -> typed HttpException -> ValidationExceptionFilter -> ApiFailure.

import { BadRequestException, HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_USAGE_METERS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-usage-meters-dashboard/usage-meters-dashboard-constants/superadmin-billing-usage-meters-dashboard.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminUsageMeterUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_USAGE_METERS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised for invalid/inverted/excessive date windows or unsafe integer overflows. */
export class SuperadminUsageMeterInvalidRangeException extends BadRequestException {
  constructor(
    message: string,
    errorCode: string = SUPERADMIN_USAGE_METERS_ERROR_CODES.INVALID_DATE_RANGE,
  ) {
    super({
      message,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
