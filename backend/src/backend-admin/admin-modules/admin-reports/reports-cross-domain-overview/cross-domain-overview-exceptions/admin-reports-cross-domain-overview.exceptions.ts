// RESPONSIBILITY: Typed HTTP exceptions with stable REPORTS_OVERVIEW.* error codes using HttpStatus enums (Gate 7).
// FLOW: Service/Controller -> typed exception -> GlobalExceptionFilter -> ApiError JSON.

import {
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  CROSS_DOMAIN_ERROR_CODES,
  CROSS_DOMAIN_MESSAGES,
} from '@/backend-admin/admin-modules/admin-reports/reports-cross-domain-overview/cross-domain-overview-constants/admin-reports-cross-domain-overview.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class CrossDomainUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(err(CROSS_DOMAIN_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, CROSS_DOMAIN_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED));
  }
}

export class CrossDomainBranchNotFoundException extends NotFoundException {
  constructor() {
    super(err(CROSS_DOMAIN_MESSAGES.ERR_BRANCH_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, CROSS_DOMAIN_ERROR_CODES.BRANCH_NOT_FOUND, HttpStatus.NOT_FOUND));
  }
}

export class CrossDomainQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(err(CROSS_DOMAIN_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, CROSS_DOMAIN_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
