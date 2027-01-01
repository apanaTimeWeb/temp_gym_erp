// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for features-management (Rules 6, 9, 64, 107).
// FLOW: Controllers/Services -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_FEATURES_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-features-management/features-management-constants/superadmin-features-management.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminFeatureUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.features_management.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_FEATURES_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when a requested global feature flag UUID does not exist or is soft-deleted. */
export class SuperadminFeatureNotFoundException extends NotFoundException {
  constructor(flagId: string) {
    super({
      message: `Feature flag "${flagId}" was not found.`,
      messageKey: 'errors.features_management.notFound',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_FEATURES_ERROR_CODES.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Raised when a derived or supplied global feature flag key collides with an active row. */
export class SuperadminFeatureDuplicateKeyException extends ConflictException {
  constructor(flagKey: string) {
    super({
      message: `Feature flag key "${flagKey}" already exists.`,
      messageKey: 'errors.features_management.duplicateKey',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_FEATURES_ERROR_CODES.DUPLICATE_KEY,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when canary rollout tenant IDs contain unknown or inactive gym IDs. */
export class SuperadminFeatureInvalidTenantsException extends BadRequestException {
  constructor(count: number) {
    super({
      message: `${count} requested gym identifier(s) do not exist or are inactive.`,
      messageKey: 'errors.features_management.invalidTenants',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_FEATURES_ERROR_CODES.INVALID_TENANTS,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when a flag name cannot produce a valid allowlisted flag_key identifier. */
export class SuperadminFeatureInvalidKeyException extends BadRequestException {
  constructor() {
    super({
      message: 'Feature flag key must match /^[a-z][a-z0-9_]{1,99}$/.',
      messageKey: 'errors.features_management.invalidKey',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_FEATURES_ERROR_CODES.INVALID_KEY,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised when an update payload is empty or supplies a blank feature flag name. */
export class SuperadminFeatureInvalidPayloadException extends BadRequestException {
  constructor(message = 'At least one valid feature flag field must be provided.') {
    super({
      message,
      messageKey: 'errors.features_management.invalidPayload',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_FEATURES_ERROR_CODES.INVALID_PAYLOAD,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
