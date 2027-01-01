// RESPONSIBILITY: Declares typed custom exceptions for affiliates-management (Rules 6, 9, 64, 107).
// FLOW: Repositories/Services -> typed HttpException -> ValidationExceptionFilter emits canonical ApiFailure.

import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  NotFoundException,
} from '@nestjs/common';

import { ERROR_CATEGORIES } from '@/core/constants/error-codes.constants';

import {
  SUPERADMIN_AFFILIATES_ERROR_CODES,
  SUPERADMIN_AFFILIATES_I18N_KEYS,
} from '@/backend-superadmin/superadmin-modules/superadmin-affiliates/affiliates-management/management-constants/superadmin-affiliates-management.constants';

/** Thrown when an affiliate partner UUID is absent or soft-deleted. */
export class SuperadminAffiliateNotFoundException extends NotFoundException {
  constructor() {
    super({
      message: 'Affiliate partner not found.',
      error: ERROR_CATEGORIES.NOT_FOUND,
      errorCode: SUPERADMIN_AFFILIATES_ERROR_CODES.NOT_FOUND,
      messageKey: SUPERADMIN_AFFILIATES_I18N_KEYS.NOT_FOUND,
      statusCode: HttpStatus.NOT_FOUND,
    });
  }
}

/** Thrown when referralCode or email conflicts with an active affiliate partner. */
export class SuperadminAffiliateDuplicateException extends ConflictException {
  constructor() {
    super({
      message: 'An active affiliate partner already uses this referral code or email.',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_AFFILIATES_ERROR_CODES.DUPLICATE_CODE_OR_EMAIL,
      messageKey: SUPERADMIN_AFFILIATES_I18N_KEYS.DUPLICATE,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Thrown when pay commission is triggered on an affiliate with zero pending balance. */
export class SuperadminAffiliateNoPendingPayoutException extends ConflictException {
  constructor() {
    super({
      message: 'No pending commission is available to pay.',
      error: ERROR_CATEGORIES.CONFLICT,
      errorCode: SUPERADMIN_AFFILIATES_ERROR_CODES.NO_PENDING_PAYOUT,
      messageKey: SUPERADMIN_AFFILIATES_I18N_KEYS.NO_PENDING_PAYOUT,
      statusCode: HttpStatus.CONFLICT,
    });
  }
}

/** Thrown when payout amount exceeds the integer ceiling of platform_affiliate_payouts.amount_minor. */
export class SuperadminAffiliatePayoutLimitExceededException extends BadRequestException {
  constructor() {
    super({
      message: 'Pending payout exceeds the single disbursement ledger ceiling.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_AFFILIATES_ERROR_CODES.PAYOUT_LIMIT_EXCEEDED,
      messageKey: SUPERADMIN_AFFILIATES_I18N_KEYS.PAYOUT_LIMIT_EXCEEDED,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when startDate is later than endDate. */
export class SuperadminAffiliateInvalidDateRangeException extends BadRequestException {
  constructor() {
    super({
      message: 'startDate cannot be after endDate.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_AFFILIATES_ERROR_CODES.INVALID_DATE_RANGE,
      messageKey: SUPERADMIN_AFFILIATES_I18N_KEYS.INVALID_DATE_RANGE,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}

/** Thrown when sanitized partner name becomes shorter than 2 printable characters. */
export class SuperadminAffiliateInvalidContentException extends BadRequestException {
  constructor() {
    super({
      message: 'Partner name must contain at least 2 printable characters.',
      error: ERROR_CATEGORIES.VALIDATION_ERROR,
      errorCode: SUPERADMIN_AFFILIATES_ERROR_CODES.INVALID_CONTENT,
      messageKey: SUPERADMIN_AFFILIATES_I18N_KEYS.INVALID_CONTENT,
      statusCode: HttpStatus.BAD_REQUEST,
    });
  }
}
