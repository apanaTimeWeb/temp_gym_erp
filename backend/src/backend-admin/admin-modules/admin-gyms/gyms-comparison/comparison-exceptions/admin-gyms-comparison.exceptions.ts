// RESPONSIBILITY: Typed HTTP exceptions with stable GYMS_COMPARISON.* error codes using HttpStatus enums (Gate 7).
// FLOW: Service/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  GYMS_COMPARISON_ERROR_CODES,
  GYMS_COMPARISON_MESSAGES,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-comparison/comparison-constants/admin-gyms-comparison.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class GymsComparisonUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(err(GYMS_COMPARISON_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, GYMS_COMPARISON_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED));
  }
}

export class GymsComparisonInvalidRangeException extends BadRequestException {
  constructor() {
    super(err(GYMS_COMPARISON_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, GYMS_COMPARISON_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST));
  }
}

export class GymsComparisonQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(err(GYMS_COMPARISON_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, GYMS_COMPARISON_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
