// RESPONSIBILITY: Typed HTTP exceptions with stable AUDIT_LOGS.* error codes using HttpStatus enums (Gate 7).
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
  AUDIT_LOGS_ERROR_CODES,
  AUDIT_LOGS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-security/security-audit-logs-explorer/audit-logs-explorer-constants/admin-security-audit-logs-explorer.constants';

const err = (message: string, error: string, errorCode: string, statusCode: HttpStatus): Record<string, unknown> => ({
  message,
  error,
  errorCode,
  statusCode,
});

export class AuditLogsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super(err(AUDIT_LOGS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, AUDIT_LOGS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED));
  }
}

export class AuditLogsInvalidRangeException extends BadRequestException {
  constructor() {
    super(err(AUDIT_LOGS_MESSAGES.ERR_INVALID_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, AUDIT_LOGS_ERROR_CODES.INVALID_RANGE, HttpStatus.BAD_REQUEST));
  }
}

export class AuditLogsInvalidIdException extends BadRequestException {
  constructor() {
    super(err(AUDIT_LOGS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, AUDIT_LOGS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST));
  }
}

export class AuditLogsNotFoundException extends NotFoundException {
  constructor() {
    super(err(AUDIT_LOGS_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, AUDIT_LOGS_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND));
  }
}

export class AuditLogsQueryFailedException extends InternalServerErrorException {
  constructor() {
    super(err(AUDIT_LOGS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, AUDIT_LOGS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR));
  }
}
