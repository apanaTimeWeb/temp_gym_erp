// RESPONSIBILITY: Typed HTTP exceptions with stable SUB_PLANS.* error codes (Rules 28, 36, 48).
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
  SUB_PLANS_ERROR_CODES,
  SUB_PLANS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-plans/subscription-plans-constants/admin-billing-subscription-plans.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class SubPlansUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(SUB_PLANS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, SUB_PLANS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class SubPlansInvalidIdException extends BadRequestException {
  constructor() { super(err(SUB_PLANS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, SUB_PLANS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class SubPlansNotFoundException extends NotFoundException {
  constructor() { super(err(SUB_PLANS_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, SUB_PLANS_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class SubPlansAlreadyCurrentException extends ConflictException {
  constructor() { super(err(SUB_PLANS_MESSAGES.ERR_ALREADY_CURRENT, ERROR_CATEGORIES.CONFLICT, SUB_PLANS_ERROR_CODES.ALREADY_CURRENT, HttpStatus.CONFLICT)); }
}
export class SubPlansUpgradePendingException extends ConflictException {
  constructor() { super(err(SUB_PLANS_MESSAGES.ERR_UPGRADE_ALREADY_PENDING, ERROR_CATEGORIES.CONFLICT, SUB_PLANS_ERROR_CODES.UPGRADE_ALREADY_PENDING, HttpStatus.CONFLICT)); }
}
export class SubPlansQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(SUB_PLANS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, SUB_PLANS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
export class SubPlansMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(SUB_PLANS_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, SUB_PLANS_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
