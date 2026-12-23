// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for white-labeling (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import { HttpStatus, NotFoundException, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_WHITE_LABEL_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-white-labeling-settings/white-labeling-settings-constants/superadmin-white-labeling-settings.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminWhiteLabelUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.white_labeling.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_WHITE_LABEL_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested custom domain UUID does not exist or is soft-deleted. */
export class SuperadminWhiteLabelDomainNotFoundException extends NotFoundException {
  constructor(domainId: string) {
    super({
      message: `Custom domain "${domainId}" was not found.`,
      messageKey: 'errors.white_labeling.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_WHITE_LABEL_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}
