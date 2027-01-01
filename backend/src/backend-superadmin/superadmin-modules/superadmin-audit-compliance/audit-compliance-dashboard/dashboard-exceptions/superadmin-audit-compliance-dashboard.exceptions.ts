// RESPONSIBILITY: Declares typed custom exceptions for audit-compliance-dashboard (Rules 6, 9, 64, 107).
// FLOW: Controller -> typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import { HttpStatus, UnauthorizedException } from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_COMPLIANCE_ERROR_CODES,
  SUPERADMIN_COMPLIANCE_I18N_KEYS,
} from '@/backend-superadmin/superadmin-modules/superadmin-audit-compliance/audit-compliance-dashboard/dashboard-constants/superadmin-audit-compliance-dashboard.constants';

/** Thrown when request lacks a verified authenticated Superadmin actor. */
export class SuperadminComplianceUnauthenticatedException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: SUPERADMIN_COMPLIANCE_ERROR_CODES.UNAUTHENTICATED,
      messageKey: SUPERADMIN_COMPLIANCE_I18N_KEYS.UNAUTHENTICATED,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
