// RESPONSIBILITY: Owns domain-specific NestJS HTTP exceptions for billing-plans-management (Rules 9, 64).
// FLOW: Domain/Repository/Service/Controller -> typed HttpException -> ValidationExceptionFilter -> ApiFailure.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_PLANS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-plans-management/plans-management-constants/superadmin-billing-plans-management.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminPlanUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_PLANS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested plan UUID does not exist or is soft-deleted. */
export class SuperadminPlanNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Subscription plan not found.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_PLANS_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised on duplicate active plan name/code or active-tenant deletion block (409 Conflict). */
export class SuperadminPlanConflictException extends ConflictException {
  constructor(message: string, errorCode: string = SUPERADMIN_PLANS_ERROR_CODES.CONFLICT) {
    super({
      message,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised for invalid business values or unsafe integer bounds. */
export class SuperadminPlanInvalidPayloadException extends BadRequestException {
  constructor(message: string) {
    super({
      message,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_PLANS_ERROR_CODES.INVALID_PAYLOAD,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
