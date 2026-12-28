// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw DashboardOverview*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { DASHBOARD_OVERVIEW_ERROR_CODES } from '@/backend-manager/manager-modules/manager-dashboard/dashboard-overview/overview-constants/manager-dashboard-overview.constants';

export class DashboardOverviewDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class DashboardOverviewUnauthenticatedException extends DashboardOverviewDomainException {
  constructor() {
    super(
      DASHBOARD_OVERVIEW_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access dashboard overview.',
      HttpStatus.UNAUTHORIZED,
      'errors.dashboard_overview.unauthenticated',
    );
  }
}

export class DashboardOverviewInvalidDateRangeException extends DashboardOverviewDomainException {
  constructor() {
    super(
      DASHBOARD_OVERVIEW_ERROR_CODES.INVALID_DATE_RANGE,
      'Provided startDate must be on or before endDate in YYYY-MM-DD format.',
      HttpStatus.BAD_REQUEST,
      'errors.dashboard_overview.invalid_date_range',
    );
  }
}

export class DashboardOverviewQueryFailedException extends DashboardOverviewDomainException {
  constructor() {
    super(
      DASHBOARD_OVERVIEW_ERROR_CODES.QUERY_FAILED,
      'Unable to load dashboard overview metrics right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.dashboard_overview.query_failed',
    );
  }
}
