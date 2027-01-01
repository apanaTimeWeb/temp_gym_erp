// RESPONSIBILITY: Domain exceptions with 3-part error codes and i18n messageKeys for integrations-management (Rules 6, 9, 64, 107).
// FLOW: Controllers/Orchestrator -> ValidationExceptionFilter -> canonical ApiFailure envelope.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import { SUPERADMIN_INTEGRATIONS_ERROR_CODES } from '@/backend-superadmin/superadmin-modules/superadmin-platform-configuration/platform-configuration-integrations-management/integrations-management-constants/superadmin-integrations-management.constants';

/** Raised when authenticated Superadmin actor is missing from request context. */
export class SuperadminIntegrationUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      messageKey: 'errors.integrations_management.unauthenticated',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_INTEGRATIONS_ERROR_CODES.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}

/** Raised when the requested tenantId does not reference an active gym in MASTER_DB.platform_gyms. */
export class SuperadminIntegrationInvalidTenantException extends BadRequestException {
  constructor() {
    super({
      message: 'Selected gym tenant does not exist or is inactive.',
      messageKey: 'errors.integrations_management.invalidTenant',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_INTEGRATIONS_ERROR_CODES.INVALID_TENANT,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Raised on rare SHA-256 hash collision during API key creation. */
export class SuperadminIntegrationDuplicateKeyException extends ConflictException {
  constructor() {
    super({
      message: 'Generated API key collided with an existing record. Please retry.',
      messageKey: 'errors.integrations_management.duplicateKey',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_INTEGRATIONS_ERROR_CODES.DUPLICATE_KEY,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Raised when the canonical developer_api integration anchor row cannot be resolved. */
export class SuperadminIntegrationAnchorUnavailableException extends InternalServerErrorException {
  constructor() {
    super({
      message: 'Developer API integration anchor could not be resolved.',
      messageKey: 'errors.integrations_management.anchorUnavailable',
      error: ERROR_CATEGORIES.INTERNAL_SERVER_ERROR,
      errorCode: SUPERADMIN_INTEGRATIONS_ERROR_CODES.ANCHOR_UNAVAILABLE,
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    });
  }
}

/** Raised when sanitized API key label is blank or shorter than the minimum length. */
export class SuperadminIntegrationInvalidLabelException extends BadRequestException {
  constructor() {
    super({
      message: 'API key label must contain at least 3 visible characters.',
      messageKey: 'errors.integrations_management.invalidLabel',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_INTEGRATIONS_ERROR_CODES.INVALID_LABEL,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
