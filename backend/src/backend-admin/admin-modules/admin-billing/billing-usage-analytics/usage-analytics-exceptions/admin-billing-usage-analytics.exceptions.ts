// RESPONSIBILITY: Typed HTTP exceptions with stable USAGE.* error codes using HttpStatus enums (Gate 7, Rules 28, 36, 48).
// FLOW: Services/Controllers -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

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
  USAGE_ERROR_CODES,
  USAGE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-usage-analytics/usage-analytics-constants/admin-billing-usage-analytics.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class UsageUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(USAGE_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, USAGE_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class UsageInvalidTierException extends BadRequestException {
  constructor() { super(err(USAGE_MESSAGES.ERR_INVALID_TIER, ERROR_CATEGORIES.VALIDATION_ERROR, USAGE_ERROR_CODES.INVALID_TIER, HttpStatus.BAD_REQUEST)); }
}
export class UsageNotFoundException extends NotFoundException {
  constructor() { super(err(USAGE_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, USAGE_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class UsagePlanNotFoundException extends NotFoundException {
  constructor() { super(err(USAGE_MESSAGES.ERR_PLAN_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, USAGE_ERROR_CODES.PLAN_NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class UsageAlreadyCurrentException extends ConflictException {
  constructor() { super(err(USAGE_MESSAGES.ERR_ALREADY_CURRENT, ERROR_CATEGORIES.CONFLICT, USAGE_ERROR_CODES.ALREADY_CURRENT, HttpStatus.CONFLICT)); }
}
export class UsageUpgradePendingException extends ConflictException {
  constructor() { super(err(USAGE_MESSAGES.ERR_UPGRADE_ALREADY_PENDING, ERROR_CATEGORIES.CONFLICT, USAGE_ERROR_CODES.UPGRADE_ALREADY_PENDING, HttpStatus.CONFLICT)); }
}
export class UsageQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(USAGE_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, USAGE_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
export class UsageMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(USAGE_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, USAGE_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
