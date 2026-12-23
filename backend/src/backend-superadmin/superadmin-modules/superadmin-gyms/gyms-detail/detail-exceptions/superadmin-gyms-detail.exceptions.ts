// RESPONSIBILITY: Domain exception for missing gym detail record (Rule 64).
// FLOW: Detail orchestrator -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { HttpStatus, NotFoundException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_GYM_DETAIL_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-gyms/gyms-detail/detail-constants/superadmin-gyms-detail.constants';

/** Raised when business-overview is requested for a missing or soft-deleted gym UUID. */
export class SuperadminGymDetailNotFoundException extends NotFoundException {
  constructor(gymId: string) {
    super({
      message: `Gym detail overview for "${gymId}" was not found.`,
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_GYM_DETAIL_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}
