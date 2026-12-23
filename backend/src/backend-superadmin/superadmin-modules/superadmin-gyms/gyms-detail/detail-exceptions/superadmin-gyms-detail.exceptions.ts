// RESPONSIBILITY: Domain exceptions for gyms-detail with namespaced i18n messageKeys (Rules 6, 9, 64, 107).
// FLOW: Detail controller/orchestrator -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { HttpStatus, NotFoundException, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_GYM_DETAIL_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-constants/superadmin-gyms-detail.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminGymDetailUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.gyms_detail.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_GYM_DETAIL_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when business-overview is requested for a missing or soft-deleted gym UUID. */
export class SuperadminGymDetailNotFoundException extends NotFoundException {
  constructor(gymId: string) {
    super({
      message: `Gym detail overview for "${gymId}" was not found.`,
      messageKey: 'errors.gyms_detail.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_GYM_DETAIL_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}
