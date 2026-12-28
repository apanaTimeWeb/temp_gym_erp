// RESPONSIBILITY: Typed domain HTTP exceptions with stable DOMAIN.ENTITY.REASON error codes and i18n keys (Rules 5, 6, 9, 107).
// FLOW: Services/Controllers -> throw ChurnRecovery*Exception -> GlobalExceptionFilter -> ApiFailure.

import { HttpException, HttpStatus } from '@nestjs/common';

import { CHURN_RECOVERY_ERROR_CODES } from '@/backend-manager/manager-modules/manager-communications/communications-churn-recovery/churn-recovery-constants/manager-communications-churn-recovery.constants';

/** Base exception carrying structured errorCode and i18nKey for safe public serialization. */
export class ChurnRecoveryDomainException extends HttpException {
  constructor(
    public readonly errorCode: string,
    message: string,
    status: HttpStatus,
    public readonly i18nKey: string,
  ) {
    super({ errorCode, message, i18nKey }, status);
  }
}

export class ChurnRecoveryUnauthenticatedException extends ChurnRecoveryDomainException {
  constructor() {
    super(
      CHURN_RECOVERY_ERROR_CODES.UNAUTHENTICATED,
      'Authentication is required to access churn recovery.',
      HttpStatus.UNAUTHORIZED,
      'errors.churn_recovery.unauthenticated',
    );
  }
}

export class ChurnRecoveryInvalidMemberIdException extends ChurnRecoveryDomainException {
  constructor() {
    super(
      CHURN_RECOVERY_ERROR_CODES.INVALID_MEMBER_ID,
      'Provided member identifier is not a valid UUID.',
      HttpStatus.BAD_REQUEST,
      'errors.churn_recovery.invalid_member_id',
    );
  }
}

export class ChurnRecoveryMemberNotFoundException extends ChurnRecoveryDomainException {
  constructor() {
    super(
      CHURN_RECOVERY_ERROR_CODES.MEMBER_NOT_FOUND,
      'The requested member was not found in this branch.',
      HttpStatus.NOT_FOUND,
      'errors.churn_recovery.member_not_found',
    );
  }
}

export class ChurnRecoverySubjectRequiredException extends ChurnRecoveryDomainException {
  constructor() {
    super(
      CHURN_RECOVERY_ERROR_CODES.SUBJECT_REQUIRED,
      'Subject must be at least 3 characters for email outreach.',
      HttpStatus.BAD_REQUEST,
      'errors.churn_recovery.subject_required',
    );
  }
}

export class ChurnRecoveryContactMissingException extends ChurnRecoveryDomainException {
  constructor() {
    super(
      CHURN_RECOVERY_ERROR_CODES.CONTACT_MISSING,
      'Member does not have a valid contact address for the selected channel.',
      HttpStatus.CONFLICT,
      'errors.churn_recovery.contact_missing',
    );
  }
}

export class ChurnRecoveryQueryFailedException extends ChurnRecoveryDomainException {
  constructor() {
    super(
      CHURN_RECOVERY_ERROR_CODES.QUERY_FAILED,
      'Unable to load churn recovery data right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.churn_recovery.query_failed',
    );
  }
}

export class ChurnRecoveryMutationFailedException extends ChurnRecoveryDomainException {
  constructor() {
    super(
      CHURN_RECOVERY_ERROR_CODES.MUTATION_FAILED,
      'Unable to queue win-back outreach right now.',
      HttpStatus.INTERNAL_SERVER_ERROR,
      'errors.churn_recovery.mutation_failed',
    );
  }
}
