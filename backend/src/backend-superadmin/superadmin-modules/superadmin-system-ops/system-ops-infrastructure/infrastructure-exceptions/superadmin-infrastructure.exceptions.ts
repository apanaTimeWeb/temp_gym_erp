// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for infrastructure (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_INFRASTRUCTURE_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-system-ops/system-ops-infrastructure/infrastructure-constants/superadmin-infrastructure.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminInfrastructureUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.system_ops_infrastructure.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_INFRASTRUCTURE_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
