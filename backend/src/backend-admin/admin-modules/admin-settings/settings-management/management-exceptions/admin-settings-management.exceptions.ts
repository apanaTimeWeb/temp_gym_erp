// RESPONSIBILITY: Defines typed HttpException subclasses for settings-management using HttpStatus enum (Rules 28, 64, 94).
// FLOW: Controllers/Services/Repositories -> typed exceptions -> GlobalExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SETTINGS_I18N_KEYS,
  SETTINGS_MANAGEMENT_ERROR_CODES,
} from '@/backend-admin/admin-modules/admin-settings/settings-management/management-constants/admin-settings-management.constants';

/** Thrown when an authenticated actor claim is missing from request context (HTTP 401). */
export class AdminSettingsUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required to access gym settings.',
      messageKey: SETTINGS_I18N_KEYS.UNAUTHENTICATED,
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Thrown when updateSettings receives an empty body or section with zero fields (HTTP 400). */
export class AdminSettingsEmptyPayloadException extends BadRequestException {
  constructor() {
    super({
      message: 'At least one settings field is required to update configuration.',
      messageKey: SETTINGS_I18N_KEYS.EMPTY_PAYLOAD,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.EMPTY_PAYLOAD,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Defense-in-depth rejection when a caller attempts to mutate read-only general.twoFactorAuth (HTTP 400). */
export class AdminSettingsTwoFactorReadOnlyException extends BadRequestException {
  constructor() {
    super({
      message: 'Two-factor authentication status is read-only on generic settings updates.',
      messageKey: SETTINGS_I18N_KEYS.TWO_FACTOR_READ_ONLY,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.TWO_FACTOR_READ_ONLY,
      statusCode: HttpStatus.BAD_REQUEST,
      validationErrors: [
        {
          field: 'general.twoFactorAuth',
          message: 'twoFactorAuth cannot be modified through updateSettings.',
        },
      ],
    });
  }
}

/** Thrown when appStoreLink or playStoreLink violates HTTPS/no-userinfo rules (HTTP 400). */
export class AdminSettingsInvalidAppStoreUrlException extends BadRequestException {
  constructor(field: 'integration.appStoreLink' | 'integration.playStoreLink') {
    super({
      message: 'Store link must be a valid HTTPS URL without embedded credentials.',
      messageKey: SETTINGS_I18N_KEYS.INVALID_APP_STORE_URL,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.INVALID_APP_STORE_URL,
      statusCode: HttpStatus.BAD_REQUEST,
      validationErrors: [
        { field, message: 'Only HTTPS URLs without embedded credentials are permitted.' },
      ],
    });
  }
}

/** Thrown when webhookUrl fails HTTPS or SSRF private/loopback hostname checks (HTTP 400). */
export class AdminSettingsInvalidWebhookUrlException extends BadRequestException {
  constructor() {
    super({
      message: 'Webhook URL must be a valid public HTTPS endpoint.',
      messageKey: SETTINGS_I18N_KEYS.INVALID_WEBHOOK_URL,
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.INVALID_WEBHOOK_URL,
      statusCode: HttpStatus.BAD_REQUEST,
      validationErrors: [
        {
          field: 'integration.webhookUrl',
          message: 'Webhook URL must use HTTPS and point to a public hostname.',
        },
      ],
    });
  }
}

/** Thrown when reading settings or role permissions fails unexpectedly (HTTP 500, zero raw SQL leaked). */
export class AdminSettingsQueryFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Unable to load gym settings at this time.',
      messageKey: SETTINGS_I18N_KEYS.QUERY_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.QUERY_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

/** Thrown when persisting settings fails unexpectedly (HTTP 500, zero raw SQL leaked). */
export class AdminSettingsUpdateFailedException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Unable to save gym settings at this time.',
      messageKey: SETTINGS_I18N_KEYS.UPDATE_FAILED,
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: SETTINGS_MANAGEMENT_ERROR_CODES.UPDATE_FAILED,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}
