// RESPONSIBILITY: Typed HTTP exceptions with stable MEM_GROWTH_REPORT.* error codes using HttpStatus enums (Gate 7).
// FLOW: Service/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  MEM_GROWTH_ERROR_CODES,
  MEM_GROWTH_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-membership-growth-report/membership-growth-report-constants/admin-sales-membership-growth-report.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class MemGrowthUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(err(MEM_GROWTH_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, MEM_GROWTH_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED));
  }
}

export class MemGrowthInvalidRangeException extends BadRequestException {
  constructor() {
    super(err(MEM_GROWTH_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, MEM_GROWTH_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST));
  }
}

export class MemGrowthBranchNotFoundException extends NotFoundException {
  constructor() {
    super(err(MEM_GROWTH_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, MEM_GROWTH_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND));
  }
}

export class MemGrowthQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(err(MEM_GROWTH_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, MEM_GROWTH_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
