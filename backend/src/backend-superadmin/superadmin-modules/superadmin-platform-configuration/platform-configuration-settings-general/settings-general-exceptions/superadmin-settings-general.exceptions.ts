// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for settings-general (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_SETTINGS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-settings-general/settings-general-constants/superadmin-settings-general.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminSettingUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.settings_general.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_SETTINGS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested platform setting UUID does not exist or is soft-deleted. */
export class SuperadminSettingNotFoundException extends NotFoundException {
  constructor(settingId: string) {
    super({
      message: `Platform setting "${settingId}" was not found.`,
      messageKey: 'errors.settings_general.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_SETTINGS_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when the submitted value violates the target setting's dataType or write-only secret policy. */
export class SuperadminSettingInvalidValueException extends BadRequestException {
  constructor(message = 'Enter a valid value for this setting type.') {
    super({
      message,
      messageKey: 'errors.settings_general.invalidValue',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_SETTINGS_ERROR_CODES.INVALID_VALUE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
