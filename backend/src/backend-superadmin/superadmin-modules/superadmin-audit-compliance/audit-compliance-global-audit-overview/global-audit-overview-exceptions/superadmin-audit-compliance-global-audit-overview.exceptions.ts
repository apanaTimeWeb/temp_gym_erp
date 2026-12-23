// RESPONSIBILITY: Declares typed custom exceptions for global audit overview (Rules 6, 9, 64, 107).
// FLOW: Controller -> typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import { HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_GLOBAL_AUDIT_ERROR_CODES,
  SUPERADMIN_GLOBAL_AUDIT_I18N_KEYS,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-global-audit-overview/global-audit-overview-constants/superadmin-audit-compliance-global-audit-overview.constants';

/** Thrown when request lacks a verified authenticated Superadmin actor. */
export class SuperadminGlobalAuditUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_GLOBAL_AUDIT_ERROR_CODES.UNAUTHENTICATED,
      messageKey: SUPERADMIN_GLOBAL_AUDIT_I18N_KEYS.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
