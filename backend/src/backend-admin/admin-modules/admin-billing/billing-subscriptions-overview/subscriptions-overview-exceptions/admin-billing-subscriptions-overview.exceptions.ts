// RESPONSIBILITY: Typed HTTP exceptions with stable SUB_OVERVIEW.* error codes (Rules 28, 36, 48).
// FLOW: Services/Controllers -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUB_OVERVIEW_ERROR_CODES,
  SUB_OVERVIEW_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscriptions-overview/subscriptions-overview-constants/admin-billing-subscriptions-overview.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class SubOverviewUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(SUB_OVERVIEW_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, SUB_OVERVIEW_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class SubOverviewNotFoundException extends NotFoundException {
  constructor() { super(err(SUB_OVERVIEW_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, SUB_OVERVIEW_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class SubOverviewQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(SUB_OVERVIEW_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, SUB_OVERVIEW_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
export class SubOverviewMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(SUB_OVERVIEW_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, SUB_OVERVIEW_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
