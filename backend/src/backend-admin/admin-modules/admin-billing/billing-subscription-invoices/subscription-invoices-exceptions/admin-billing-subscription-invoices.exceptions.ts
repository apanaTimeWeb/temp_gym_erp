// RESPONSIBILITY: Typed HTTP exceptions with stable SUB_INVOICES.* error codes (Rules 28, 36, 48).
// FLOW: QueryService/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUB_INVOICES_ERROR_CODES,
  SUB_INVOICES_MESSAGES,
} from '@/backend-admin/admin-modules/admin-billing/billing-subscription-invoices/subscription-invoices-constants/admin-billing-subscription-invoices.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class SubInvoicesUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(SUB_INVOICES_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, SUB_INVOICES_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class SubInvoicesInvalidStatusException extends BadRequestException {
  constructor() { super(err(SUB_INVOICES_MESSAGES.ERR_INVALID_STATUS, ERROR_CATEGORIES.VALIDATION_ERROR, SUB_INVOICES_ERROR_CODES.INVALID_STATUS, HttpStatus.BAD_REQUEST)); }
}
export class SubInvoicesQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(SUB_INVOICES_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, SUB_INVOICES_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
