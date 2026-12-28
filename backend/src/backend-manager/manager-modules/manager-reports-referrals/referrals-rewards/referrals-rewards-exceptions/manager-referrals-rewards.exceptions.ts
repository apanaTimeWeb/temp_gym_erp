// RESPONSIBILITY: Typed HTTP exceptions with canonical errorCode & i18n keys for referrals-rewards (Rules 5, 6, 107).
// FLOW: Domain/Service/Orchestrator -> throws typed ManagerReferrals*Exception -> GlobalExceptionFilter formats ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import {
  REFERRAL_ERROR_CODES,
  REFERRAL_I18N_KEYS,
} from '@/backend-manager/manager-modules/manager-reports-referrals/referrals-rewards/referrals-rewards-constants/manager-referrals-rewards.constants';

/** Base exception carrying structured errorCode and i18n key without leaking internal SQL/stacks. */
export class ManagerReferralsBaseException extends HttpException {
  readonly errorCode: string;
  readonly i18nKey: string;

  constructor(status: HttpStatus, errorCode: string, i18nKey: string, fallbackMessage: string) {
    super({ message: fallbackMessage, errorCode, i18nKey }, status);
    this.errorCode = errorCode;
    this.i18nKey = i18nKey;
  }
}

/** Thrown when request lacks a verified authenticated actor context. */
export class ReferralUnauthenticatedException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.UNAUTHORIZED,
      REFERRAL_ERROR_CODES.UNAUTHENTICATED,
      REFERRAL_I18N_KEYS.UNAUTHENTICATED,
      'Authentication required.',
    );
  }
}

/** Thrown when a path `:id` is not a valid UUID. */
export class ReferralInvalidIdException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.BAD_REQUEST,
      REFERRAL_ERROR_CODES.INVALID_ID,
      REFERRAL_I18N_KEYS.INVALID_ID,
      'Invalid referral identifier.',
    );
  }
}

/** Thrown when a referral row does not exist inside caller tenant/branch scope. */
export class ReferralNotFoundException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      REFERRAL_ERROR_CODES.NOT_FOUND,
      REFERRAL_I18N_KEYS.NOT_FOUND,
      'Referral not found.',
    );
  }
}

/** Thrown when the referrer member does not exist in caller branch scope. */
export class ReferralReferrerNotFoundException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      REFERRAL_ERROR_CODES.REFERRER_NOT_FOUND,
      REFERRAL_I18N_KEYS.REFERRER_NOT_FOUND,
      'Referrer member not found in this branch.',
    );
  }
}

/** Thrown when a blacklisted member attempts to refer a new lead. */
export class ReferralReferrerBlacklistedException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      REFERRAL_ERROR_CODES.REFERRER_BLACKLISTED,
      REFERRAL_I18N_KEYS.REFERRER_BLACKLISTED,
      'Blacklisted members cannot create referrals.',
    );
  }
}

/** Thrown when an optional referral_source ID is missing from caller gym scope. */
export class ReferralSourceNotFoundException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.NOT_FOUND,
      REFERRAL_ERROR_CODES.SOURCE_NOT_FOUND,
      REFERRAL_I18N_KEYS.SOURCE_NOT_FOUND,
      'Referral source not found.',
    );
  }
}

/** Thrown when an active PENDING referral already exists for the same phone in caller branch. */
export class ReferralDuplicatePhoneException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      REFERRAL_ERROR_CODES.DUPLICATE_PHONE,
      REFERRAL_I18N_KEYS.DUPLICATE_PHONE,
      'An active pending referral already exists for this phone number.',
    );
  }
}

/** Thrown when claiming a reward for a referral that is not JOINED or has no pending reward. */
export class ReferralNotEligibleForClaimException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      REFERRAL_ERROR_CODES.NOT_ELIGIBLE_CLAIM,
      REFERRAL_I18N_KEYS.NOT_ELIGIBLE_CLAIM,
      'Referral is not eligible for reward claim.',
    );
  }
}

/** Thrown when attempting to claim an already-claimed reward (double-payout guard). */
export class ReferralRewardAlreadyClaimedException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      REFERRAL_ERROR_CODES.ALREADY_CLAIMED,
      REFERRAL_I18N_KEYS.ALREADY_CLAIMED,
      'Referral reward has already been claimed.',
    );
  }
}

/** Thrown when the reward expiry date has already passed. */
export class ReferralRewardExpiredException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.CONFLICT,
      REFERRAL_ERROR_CODES.REWARD_EXPIRED,
      REFERRAL_I18N_KEYS.REWARD_EXPIRED,
      'Referral reward has expired.',
    );
  }
}

/** Thrown when a read query fails unexpectedly (never converted into empty array or zero). */
export class ReferralQueryFailedException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.INTERNAL_SERVER_ERROR,
      REFERRAL_ERROR_CODES.QUERY_FAILED,
      REFERRAL_I18N_KEYS.QUERY_FAILED,
      'Unable to load referrals at this time.',
    );
  }
}

/** Thrown when a transactional write fails unexpectedly. */
export class ReferralMutationFailedException extends ManagerReferralsBaseException {
  constructor() {
    super(
      HttpStatus.INTERNAL_SERVER_ERROR,
      REFERRAL_ERROR_CODES.MUTATION_FAILED,
      REFERRAL_I18N_KEYS.MUTATION_FAILED,
      'Unable to process referral action at this time.',
    );
  }
}
