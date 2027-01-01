// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for billing-plans-catalog (Rules 28, 36, 48).
// FLOW: Services/Controllers -> throw typed exception -> GlobalExceptionFilter -> canonical ApiError JSON.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  PLANS_ERROR_CODES,
  PLANS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-plans-catalog/plans-catalog-constants/admin-billing-plans-catalog.constants';

/** Raised when actor context is absent on a protected endpoint. */
export class PlansUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_UNAUTHENTICATED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: PLANS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when a plan ID is not a valid RFC UUID. */
export class PlansInvalidIdException extends BadRequestException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_INVALID_ID,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PLANS_ERROR_CODES.INVALID_ID,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when currency code is not a valid ISO-4217 uppercase 3-letter code. */
export class PlansInvalidCurrencyException extends BadRequestException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_INVALID_CURRENCY,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PLANS_ERROR_CODES.INVALID_CURRENCY,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when tax rate falls outside 0..100 or tax_rate_bps outside 0..10000. */
export class PlansInvalidTaxRateException extends BadRequestException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_INVALID_TAX_RATE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PLANS_ERROR_CODES.INVALID_TAX_RATE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when plan name is shorter than 2 characters after sanitization. */
export class PlansInvalidNameException extends BadRequestException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_INVALID_NAME,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PLANS_ERROR_CODES.INVALID_NAME,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when an explicitly provided plan code is empty after sanitization. */
export class PlansInvalidCodeException extends BadRequestException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_INVALID_CODE,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PLANS_ERROR_CODES.INVALID_CODE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when plan features list is empty after sanitization and trimming. */
export class PlansInvalidFeaturesException extends BadRequestException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_INVALID_FEATURES,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: PLANS_ERROR_CODES.INVALID_FEATURES,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when plan does not exist, is soft-deleted, or belongs to another gym. */
export class PlansNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_NOT_FOUND,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: PLANS_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when plan code collides with an active plan in the same gym. */
export class PlansDuplicateCodeException extends ConflictException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_DUPLICATE_CODE,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: PLANS_ERROR_CODES.DUPLICATE_CODE,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when deleting a plan still referenced by active or pending member subscriptions. */
export class PlansInUseException extends ConflictException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_PLAN_IN_USE,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: PLANS_ERROR_CODES.PLAN_IN_USE,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised on unexpected read failure without leaking SQL or raw errors. */
export class PlansQueryFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_QUERY_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: PLANS_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

/** Raised on unexpected write failure without leaking SQL or raw errors. */
export class PlansMutationFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: PLANS_MESSAGES.ERR_MUTATION_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: PLANS_ERROR_CODES.MUTATION_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}
