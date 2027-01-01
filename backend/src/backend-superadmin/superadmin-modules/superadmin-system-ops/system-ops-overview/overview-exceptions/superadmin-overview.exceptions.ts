// RESPONSIBILITY: Domain exception with 3-part error code and i18n messageKey for system-ops-overview (Rules 6, 9, 107).
// FLOW: QueryController -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_OVERVIEW_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-overview/overview-constants/superadmin-overview.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminOverviewUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.system_ops_overview.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_OVERVIEW_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
