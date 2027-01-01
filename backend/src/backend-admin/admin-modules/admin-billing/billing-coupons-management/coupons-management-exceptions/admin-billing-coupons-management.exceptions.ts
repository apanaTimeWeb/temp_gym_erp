// RESPONSIBILITY: Typed HTTP exceptions with stable machine-readable error codes for billing-coupons-management (Rules 28, 36, 48).
// FLOW: Services/Controllers -> throw typed exception -> GlobalExceptionFilter -> ApiError JSON.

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
  COUPONS_ERROR_CODES,
  COUPONS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-coupons-management/coupons-management-constants/admin-billing-coupons-management.constants';

const errPayload = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class CouponsUnauthenticatedException extends UnauthorizedException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, COUPONS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class CouponsInvalidIdException extends BadRequestException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, COUPONS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class CouponsInvalidDateRangeException extends BadRequestException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_INVALID_DATE_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, COUPONS_ERROR_CODES.INVALID_DATE_RANGE, HttpStatus.BAD_REQUEST)); }
}
export class CouponsInvalidDiscountException extends BadRequestException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_INVALID_DISCOUNT_VALUE, ERROR_CATEGORIES.VALIDATION_ERROR, COUPONS_ERROR_CODES.INVALID_DISCOUNT_VALUE, HttpStatus.BAD_REQUEST)); }
}
export class CouponsInvalidBranchScopeException extends BadRequestException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_INVALID_BRANCH_SCOPE, ERROR_CATEGORIES.VALIDATION_ERROR, COUPONS_ERROR_CODES.INVALID_BRANCH_SCOPE, HttpStatus.BAD_REQUEST)); }
}
export class CouponsInvalidUsageLimitException extends BadRequestException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_INVALID_USAGE_LIMIT, ERROR_CATEGORIES.VALIDATION_ERROR, COUPONS_ERROR_CODES.INVALID_USAGE_LIMIT, HttpStatus.BAD_REQUEST)); }
}
export class CouponsInvalidCurrencyException extends BadRequestException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_INVALID_CURRENCY, ERROR_CATEGORIES.VALIDATION_ERROR, COUPONS_ERROR_CODES.INVALID_CURRENCY, HttpStatus.BAD_REQUEST)); }
}
export class CouponsInvalidCodeException extends BadRequestException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_INVALID_CODE, ERROR_CATEGORIES.VALIDATION_ERROR, COUPONS_ERROR_CODES.INVALID_CODE, HttpStatus.BAD_REQUEST)); }
}
export class CouponsInvalidDescriptionException extends BadRequestException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_INVALID_DESCRIPTION, ERROR_CATEGORIES.VALIDATION_ERROR, COUPONS_ERROR_CODES.INVALID_DESCRIPTION, HttpStatus.BAD_REQUEST)); }
}
export class CouponsNotFoundException extends NotFoundException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, COUPONS_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class CouponsBranchNotFoundException extends NotFoundException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, COUPONS_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class CouponsDuplicateCodeException extends ConflictException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_DUPLICATE_CODE, ERROR_CATEGORIES.CONFLICT, COUPONS_ERROR_CODES.DUPLICATE_CODE, HttpStatus.CONFLICT)); }
}
export class CouponsExpiredException extends ConflictException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_COUPON_EXPIRED, ERROR_CATEGORIES.CONFLICT, COUPONS_ERROR_CODES.COUPON_EXPIRED, HttpStatus.CONFLICT)); }
}
export class CouponsQueryFailedException extends InternalServerErrorException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, COUPONS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
export class CouponsMutationFailedException extends InternalServerErrorException {
  constructor() { super(errPayload(COUPONS_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, COUPONS_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
