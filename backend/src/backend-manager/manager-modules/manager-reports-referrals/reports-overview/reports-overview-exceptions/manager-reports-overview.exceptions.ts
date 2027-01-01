// RESPONSIBILITY: Typed HTTP exceptions for manager reports-overview including honest export CONTRACT_CONFLICT (Rules 5, 6, 11, 107).
// FLOW: Controllers/Services -> throw ReportsOverview*Exception -> ValidationExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { MANAGER_REPORTS_ERROR_CODES } from '@/backend-manager/manager-modules/manager-reports-referrals/reports-overview/reports-overview-constants/manager-reports-overview.constants';

/** Thrown when request lacks authenticated actor context. */
export class ReportsOverviewUnauthenticatedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Authentication is required.',
        error: ERROR_CATEGORIES.UNAUTHORIZED,
        errorCode: MANAGER_REPORTS_ERROR_CODES.UNAUTHENTICATED,
        i18nKey: 'errors.unauthenticated',
        statusCode: HttpStatus.UNAUTHORIZED,
      },
      HttpStatus.UNAUTHORIZED,
    );
  }
}

/** Thrown when custom range omits dates or startDate > endDate. */
export class ReportsOverviewInvalidDateRangeException extends HttpException {
  constructor() {
    super(
      {
        message: 'Provide valid startDate and endDate where startDate is not after endDate.',
        error: ERROR_CATEGORIES.VALIDATION_ERROR,
        errorCode: MANAGER_REPORTS_ERROR_CODES.INVALID_DATE_RANGE,
        i18nKey: 'errors.invalidDateRange',
        statusCode: HttpStatus.BAD_REQUEST,
      },
      HttpStatus.BAD_REQUEST,
    );
  }
}

/** Fail-closed conflict preserving POST /reports/export pending security/RBAC export policy sign-off (FE §19). */
export class ReportsOverviewExportConflictException extends HttpException {
  constructor() {
    super(
      {
        message:
          'Manager report export is blocked pending CONTRACT_CONFLICT resolution with platform export policy (Admin/Superadmin only).',
        error: ERROR_CATEGORIES.CONFLICT,
        errorCode: MANAGER_REPORTS_ERROR_CODES.EXPORT_CONTRACT_CONFLICT,
        i18nKey: 'errors.exportContractConflict',
        statusCode: HttpStatus.CONFLICT,
      },
      HttpStatus.CONFLICT,
    );
  }
}

/** Thrown on unexpected DB failure (never fakes zero KPIs). */
export class ReportsOverviewQueryFailedException extends HttpException {
  constructor() {
    super(
      {
        message: 'Unable to load reports summary right now.',
        error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
        errorCode: MANAGER_REPORTS_ERROR_CODES.QUERY_FAILED,
        i18nKey: 'errors.queryFailed',
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      },
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
  }
}
