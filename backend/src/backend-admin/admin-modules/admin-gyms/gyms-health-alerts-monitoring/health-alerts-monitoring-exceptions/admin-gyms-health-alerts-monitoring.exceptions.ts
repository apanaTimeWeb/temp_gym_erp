// RESPONSIBILITY: Typed HTTP exceptions with stable HEALTH_ALERTS.* error codes (Rules 28, 36, 48).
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
  HEALTH_ALERTS_ERROR_CODES,
  HEALTH_ALERTS_MESSAGES,
} from '@/backend-admin/admin-modules/admin-gyms/gyms-health-alerts-monitoring/health-alerts-monitoring-constants/admin-gyms-health-alerts-monitoring.constants';

const err = (message: string, error: string, errorCode: string, statusCode: number): Record<string, unknown> => ({
  message, error, errorCode, statusCode,
});

export class HealthAlertsUnauthenticatedException extends UnauthorizedException {
  constructor() { super(err(HEALTH_ALERTS_MESSAGES.ERR_UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, HEALTH_ALERTS_ERROR_CODES.UNAUTHENTICATED, HttpStatus.UNAUTHORIZED)); }
}
export class HealthAlertsInvalidIdException extends BadRequestException {
  constructor() { super(err(HEALTH_ALERTS_MESSAGES.ERR_INVALID_ID, ERROR_CATEGORIES.VALIDATION_ERROR, HEALTH_ALERTS_ERROR_CODES.INVALID_ID, HttpStatus.BAD_REQUEST)); }
}
export class HealthAlertsInvalidSeverityException extends BadRequestException {
  constructor() { super(err(HEALTH_ALERTS_MESSAGES.ERR_INVALID_SEVERITY, ERROR_CATEGORIES.VALIDATION_ERROR, HEALTH_ALERTS_ERROR_CODES.INVALID_SEVERITY, HttpStatus.BAD_REQUEST)); }
}
export class HealthAlertsNotFoundException extends NotFoundException {
  constructor() { super(err(HEALTH_ALERTS_MESSAGES.ERR_NOT_FOUND, ERROR_CATEGORIES.NOT_FOUND, HEALTH_ALERTS_ERROR_CODES.NOT_FOUND, HttpStatus.NOT_FOUND)); }
}
export class HealthAlertsAlreadyDismissedException extends ConflictException {
  constructor() { super(err(HEALTH_ALERTS_MESSAGES.ERR_ALREADY_DISMISSED, ERROR_CATEGORIES.CONFLICT, HEALTH_ALERTS_ERROR_CODES.ALREADY_DISMISSED, HttpStatus.CONFLICT)); }
}
export class HealthAlertsQueryFailedException extends InternalServerErrorException {
  constructor() { super(err(HEALTH_ALERTS_MESSAGES.ERR_QUERY_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, HEALTH_ALERTS_ERROR_CODES.QUERY_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
export class HealthAlertsMutationFailedException extends InternalServerErrorException {
  constructor() { super(err(HEALTH_ALERTS_MESSAGES.ERR_MUTATION_FAILED, ERROR_CATEGORIES.INTERNAL_SERVER_ERROR, HEALTH_ALERTS_ERROR_CODES.MUTATION_FAILED, HttpStatus.INTERNAL_SERVER_ERROR)); }
}
