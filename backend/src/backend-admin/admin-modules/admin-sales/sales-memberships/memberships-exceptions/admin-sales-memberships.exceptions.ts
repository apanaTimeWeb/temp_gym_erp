// RESPONSIBILITY: Typed HTTP exceptions with stable SALES_MEMBERSHIPS.* error codes using HttpStatus enums (Gate 7).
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
  SALES_MEMBERSHIPS_ERROR_CODES,
  SALES_MEMBERSHIPS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-sales/sales-memberships/memberships-constants/admin-sales-memberships.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class SalesMembershipsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(
      err(
        SALES_MEMBERSHIPS_MESSAGES.ERR_UNAUTHENTICATED,
        ERROR_CATEGORIES.UNAUTHORIZED,
        SALES_MEMBERSHIPS_ERROR_CODES.UNAUTHENTICATED,
        HttpStatus.UNAUTHORIZED,
      ),
    );
  }
}

export class SalesMembershipsInvalidRangeException extends BadRequestException {
  constructor() {
    super(
      err(
        SALES_MEMBERSHIPS_MESSAGES.ERR_INVALID_RANGE,
        ERROR_CATEGORIES.VALIDATION_ERROR,
        SALES_MEMBERSHIPS_ERROR_CODES.INVALID_RANGE,
        HttpStatus.BAD_REQUEST,
      ),
    );
  }
}

export class SalesMembershipsBranchNotFoundException extends NotFoundException {
  constructor() {
    super(
      err(
        SALES_MEMBERSHIPS_MESSAGES.ERR_BRANCH_NOT_FOUND,
        ERROR_CATEGORIES.NOT_FOUND,
        SALES_MEMBERSHIPS_ERROR_CODES.BRANCH_NOT_FOUND,
        HttpStatus.NOT_FOUND,
      ),
    );
  }
}

export class SalesMembershipsQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(
      err(
        SALES_MEMBERSHIPS_MESSAGES.ERR_QUERY_FAILED,
        ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        SALES_MEMBERSHIPS_ERROR_CODES.QUERY_FAILED,
        HttpStatus.INTERNAL_SERVER_ERROR,
      ),
    );
  }
}
