// RESPONSIBILITY: Declares typed custom exceptions for Member Portal (Rules 6, 9, 64, 107).
// FLOW: Controller/Service -> throws typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import { HttpStatus, NotFoundException, UnauthorizedException } from '@nestjs/common';

import { CORE_ERROR_CODES, ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  MEMBER_ACCOUNT_OVERVIEW_ERROR_CODES,
  MEMBER_ACCOUNT_OVERVIEW_I18N_KEYS,
} from '@/backend-member/member-modules/member-account/account-overview/account-overview-constants/member-account-overview.constants';

/** Thrown when the authenticated MEMBER actor has no linked active profile in TENANT_DB. */
export class MemberAccountOverviewProfileNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Member profile linked to this account was not found.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: MEMBER_ACCOUNT_OVERVIEW_ERROR_CODES.PROFILE_NOT_FOUND,
      messageKey: MEMBER_ACCOUNT_OVERVIEW_I18N_KEYS.PROFILE_NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown when authenticated actor context lacks userId. */
export class MemberAccountOverviewAuthRequiredException extends UnauthorizedException {
  constructor() {
    super({
      message: 'Authentication required.',
      error: ERROR_CATEGORIES.UNAUTHORIZED,
      errorCode: CORE_ERROR_CODES.AUTH_TOKEN_MISSING,
      statusCode: HttpStatus.UNAUTHORIZED,
    });
  }
}
