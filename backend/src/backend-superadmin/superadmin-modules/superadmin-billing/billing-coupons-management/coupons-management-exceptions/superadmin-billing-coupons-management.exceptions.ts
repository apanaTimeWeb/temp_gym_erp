// RESPONSIBILITY: Declares typed custom exceptions for billing-coupons-management (Rules 6, 9, 64).
// FLOW: Controller/Orchestrator/Repository -> typed HttpException -> ValidationExceptionFilter emits ApiFailure.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_COUPONS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-coupons-management/coupons-management-constants/superadmin-billing-coupons-management.constants';

/** Thrown when request lacks a verified authenticated Superadmin actor. */
export class SuperadminCouponUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_COUPONS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Thrown when coupon ID does not exist in expected active/deleted scope. */
export class SuperadminCouponNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Coupon not found.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_COUPONS_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown on duplicate active coupon code (PostgreSQL 23505). */
export class SuperadminCouponDuplicateCodeException extends ConflictException {
  constructor() {
    super({
      message: 'A coupon with this code already exists.',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_COUPONS_ERROR_CODES.DUPLICATE_CODE,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Thrown when business invariants fail (e.g., maxUses < usedCount or already restored). */
export class SuperadminCouponConflictException extends ConflictException {
  constructor(message: string) {
    super({
      message,
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_COUPONS_ERROR_CODES.CONFLICT,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Thrown when payload fails coupon domain bounds (percentage > 100, invalid date, empty update). */
export class SuperadminCouponInvalidPayloadException extends BadRequestException {
  constructor(message: string) {
    super({
      message,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_COUPONS_ERROR_CODES.INVALID_PAYLOAD,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
