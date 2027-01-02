// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw Membership*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { MEMBERSHIP_ERROR_CODES } from '@/backend-manager/manager-modules/manager-membership-plans/membership-lifecycle/membership-lifecycle-constants/manager-membership-lifecycle.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class MembershipDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class MembershipUnauthenticatedException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.UNAUTHENTICATED, 'Authentication is required.', HttpStatus.UNAUTHORIZED, 'errors.membership_lifecycle.unauthenticated');
  }
}

export class MembershipInvalidIdException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.INVALID_ID, 'Provided identifier is not a valid UUID.', HttpStatus.BAD_REQUEST, 'errors.membership_lifecycle.invalid_id');
  }
}

export class MembershipInvalidDateRangeException extends MembershipDomainException {
  constructor(message = 'End date must be on or after start date.') {
    super(MEMBERSHIP_ERROR_CODES.INVALID_DATE_RANGE, message, HttpStatus.BAD_REQUEST, 'errors.membership_lifecycle.invalid_date_range');
  }
}

export class MembershipPlanNotFoundException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.PLAN_NOT_FOUND, 'The requested membership plan was not found.', HttpStatus.NOT_FOUND, 'errors.membership_lifecycle.plan_not_found');
  }
}

export class MembershipPlanDuplicateException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.PLAN_DUPLICATE, 'A membership plan with these details already exists.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.plan_duplicate');
  }
}

export class MembershipPlanInUseException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.PLAN_IN_USE, 'Plan cannot be deleted while active subscriptions reference it.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.plan_in_use');
  }
}

export class MembershipPlanPriceMissingException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.PLAN_PRICE_MISSING, 'Plan must have a positive minor-unit price before activation.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.plan_price_missing');
  }
}

export class MembershipPlanFreezeDisallowedException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.PLAN_FREEZE_DISALLOWED, 'The member current plan does not allow freezing.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.plan_freeze_disallowed');
  }
}

export class MembershipMemberNotFoundException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.MEMBER_NOT_FOUND, 'Member does not exist in this branch.', HttpStatus.NOT_FOUND, 'errors.membership_lifecycle.member_not_found');
  }
}

export class MembershipMemberBlacklistedException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.MEMBER_BLACKLISTED, 'Blacklisted members cannot activate, renew, or freeze plans.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.member_blacklisted');
  }
}

export class MembershipSubscriptionNotFoundException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.SUBSCRIPTION_NOT_FOUND, 'No eligible membership subscription found for this member.', HttpStatus.NOT_FOUND, 'errors.membership_lifecycle.subscription_not_found');
  }
}

export class MembershipSubscriptionAlreadyActiveException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.SUBSCRIPTION_ALREADY_ACTIVE, 'Member already has an active overlapping subscription.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.subscription_already_active');
  }
}

export class MembershipSubscriptionNotFreezableException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.SUBSCRIPTION_NOT_FREEZABLE, 'Only ACTIVE subscriptions can be frozen.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.subscription_not_freezable');
  }
}

export class MembershipSubscriptionNotFrozenException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.SUBSCRIPTION_NOT_FROZEN, 'Only FROZEN subscriptions can be unfrozen.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.subscription_not_frozen');
  }
}

export class MembershipSubscriptionNotCancellableException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.SUBSCRIPTION_NOT_CANCELLABLE, 'Only ACTIVE, FROZEN, or PENDING subscriptions can be cancelled.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.subscription_not_cancellable');
  }
}

export class MembershipBranchNotFoundException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.BRANCH_NOT_FOUND, 'Target branch was not found or is inactive.', HttpStatus.NOT_FOUND, 'errors.membership_lifecycle.branch_not_found');
  }
}

export class MembershipSameBranchTransferException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.SAME_BRANCH_TRANSFER, 'Member is already assigned to the target branch.', HttpStatus.CONFLICT, 'errors.membership_lifecycle.same_branch_transfer');
  }
}

export class MembershipQueryFailedException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.QUERY_FAILED, 'Unable to load membership plan data right now.', HttpStatus.INTERNAL_SERVER_ERROR, 'errors.membership_lifecycle.query_failed');
  }
}

export class MembershipMutationFailedException extends MembershipDomainException {
  constructor() {
    super(MEMBERSHIP_ERROR_CODES.MUTATION_FAILED, 'Unable to process membership lifecycle change right now.', HttpStatus.INTERNAL_SERVER_ERROR, 'errors.membership_lifecycle.mutation_failed');
  }
}
