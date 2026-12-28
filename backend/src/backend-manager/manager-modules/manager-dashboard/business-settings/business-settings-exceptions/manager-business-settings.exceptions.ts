// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw BusinessSettings*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { BUSINESS_SETTINGS_ERROR_CODES } from '@/backend-manager/manager-modules/manager-dashboard/business-settings/business-settings-constants/manager-business-settings.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class BusinessSettingsDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class BusinessSettingsUnauthenticatedException extends BusinessSettingsDomainException {
  constructor() {
    super(
      BUSINESS_SETTINGS_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access business settings.',
      HttpStatus.UNAUTHORIZED,
      'errors.business_settings.unauthenticated',
    );
  }
}

export class BusinessSettingsInvalidTimezoneException extends BusinessSettingsDomainException {
  constructor() {
    super(
      BUSINESS_SETTINGS_ERROR_CODES.INVALID_TIMEZONE,
      'Provided timezone is not a valid IANA timezone identifier.',
      HttpStatus.BAD_REQUEST,
      'errors.business_settings.invalid_timezone',
    );
  }
}

export class BusinessSettingsInvalidUrlException extends BusinessSettingsDomainException {
  constructor() {
    super(
      BUSINESS_SETTINGS_ERROR_CODES.INVALID_URL,
      'URL fields must be empty or start with http:// or https://.',
      HttpStatus.BAD_REQUEST,
      'errors.business_settings.invalid_url',
    );
  }
}

export class BusinessSettingsEmptyUpdateException extends BusinessSettingsDomainException {
  constructor() {
    super(
      BUSINESS_SETTINGS_ERROR_CODES.EMPTY_UPDATE,
      'At least one settings section must be provided.',
      HttpStatus.BAD_REQUEST,
      'errors.business_settings.empty_update',
    );
  }
}

export class BusinessSettingsQueryFailedException extends BusinessSettingsDomainException {
  constructor() {
    super(
      BUSINESS_SETTINGS_ERROR_CODES.QUERY_FAILED,
      'Unable to load business settings right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.business_settings.query_failed',
    );
  }
}

export class BusinessSettingsMutationFailedException extends BusinessSettingsDomainException {
  constructor() {
    super(
      BUSINESS_SETTINGS_ERROR_CODES.MUTATION_FAILED,
      'Unable to save business settings right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.business_settings.mutation_failed',
    );
  }
}
