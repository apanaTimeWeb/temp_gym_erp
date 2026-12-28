// RESPONSIBILITY: Domain-typed HTTP exceptions for dashboard-overview with stable errorCode & i18n keys (Rules 5, 6, 9, 107).
// FLOW: Controller/Service/Domain -> typed HttpException -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { TRAINER_DASHBOARD_ERROR_CODES } from '@/backend-trainer/trainer-modules/trainer-dashboard/dashboard-overview/overview-constants/trainer-dashboard-overview.constants';

class TrainerDashboardBaseException extends HttpException {
  constructor(status: HttpStatus, errorCode: string, error: string, message: string, i18nKey: string) {
    super({ statusCode: status, errorCode, error, message, i18nKey }, status);
  }
}

export class TrainerDashboardUnauthenticatedException extends TrainerDashboardBaseException {
  constructor() {
    super(HttpStatus.UNAUTHORIZED, TRAINER_DASHBOARD_ERROR_CODES.UNAUTHENTICATED, ERROR_CATEGORIES.UNAUTHORIZED, 'Authentication is required to view dashboard.', 'trainer-dashboard-overview-errors.UNAUTHENTICATED');
  }
}

export class TrainerDashboardStaffMissingException extends TrainerDashboardBaseException {
  constructor() {
    super(HttpStatus.NOT_FOUND, TRAINER_DASHBOARD_ERROR_CODES.STAFF_MISSING, ERROR_CATEGORIES.NOT_FOUND, 'Trainer staff profile was not found for this gym.', 'trainer-dashboard-overview-errors.STAFF_MISSING');
  }
}

export class TrainerDashboardInvalidDateRangeException extends TrainerDashboardBaseException {
  constructor(message = 'Dashboard end date must be greater than or equal to start date.') {
    super(HttpStatus.BAD_REQUEST, TRAINER_DASHBOARD_ERROR_CODES.INVALID_DATE_RANGE, ERROR_CATEGORIES.VALIDATION_ERROR, message, 'trainer-dashboard-overview-errors.INVALID_DATE_RANGE');
  }
}
