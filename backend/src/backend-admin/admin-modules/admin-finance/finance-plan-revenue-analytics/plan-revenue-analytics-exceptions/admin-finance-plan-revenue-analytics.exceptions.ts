// RESPONSIBILITY: Typed HTTP exceptions with stable PLAN_REVENUE.* error codes using HttpStatus enums (Gate 7).
// FLOW: Service/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  HttpStatus,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  PLAN_REVENUE_ERROR_CODES,
  PLAN_REVENUE_MESSAGES,
} from '@/backend-admin/admin-modules/admin-finance/finance-plan-revenue-analytics/plan-revenue-analytics-constants/admin-finance-plan-revenue-analytics.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class PlanRevenueUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(PLAN_REVENUE_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, PLAN_REVENUE_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class PlanRevenueQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(PLAN_REVENUE_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, PLAN_REVENUE_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
